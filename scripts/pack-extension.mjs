// 一键打包浏览器扩展：vite build → 校验 dist → 生成 release/itab-newtab-chrome-v{version}.zip
// 用法：npm run build:ext（加 --skip-build 可跳过构建，直接校验并打包现有 dist）
import { build } from 'vite'
import { deflateRawSync } from 'node:zlib'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'dist')
const RELEASE = join(ROOT, 'release')
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
const skipBuild = process.argv.includes('--skip-build')

function fail(message) {
  console.error(`\n✗ 打包失败：${message}`)
  process.exit(1)
}

// ---------- 1. 构建 ----------
if (!skipBuild) {
  console.log('▸ 正在构建（vite build）…')
  await build({ root: ROOT, logLevel: 'warn' })
  console.log('✓ 构建完成')
}

// ---------- 2. 校验 dist ----------
if (!existsSync(join(DIST, 'manifest.json'))) fail('dist 中缺少 manifest.json，请确认 public/manifest.json 存在')

const manifest = JSON.parse(readFileSync(join(DIST, 'manifest.json'), 'utf8'))

if (manifest.manifest_version !== 3) fail('manifest_version 必须为 3')
if (manifest.version !== pkg.version) {
  fail(`manifest.json 版本（${manifest.version}）与 package.json 版本（${pkg.version}）不一致`)
}
if (!manifest.chrome_url_overrides?.newtab) fail('manifest.json 缺少 chrome_url_overrides.newtab')

const manifestPaths = [
  ...Object.values(manifest.icons || {}),
  ...Object.values(manifest.action?.default_icon || {}),
  manifest.chrome_url_overrides.newtab,
  manifest.background?.service_worker,
].filter(Boolean)
for (const rel of new Set(manifestPaths)) {
  if (!existsSync(join(DIST, rel))) fail(`manifest 引用文件缺失：${rel}`)
}

// index.html 中的资源必须存在且为相对路径（扩展环境下根路径不可靠）
const html = readFileSync(join(DIST, 'index.html'), 'utf8')
for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  const ref = match[1]
  if (ref.startsWith('data:')) continue
  if (ref.startsWith('/')) fail(`index.html 引用了绝对路径资源：${ref}（请确认 vite.config.js 已设 base: './'）`)
  const rel = ref.replace(/^\.\//, '').split(/[?#]/)[0]
  if (!existsSync(join(DIST, rel))) fail(`index.html 引用资源缺失：${ref}`)
}

// 图标必须是 PNG 且宽高与文件名一致
for (const [size, rel] of Object.entries(manifest.icons || {})) {
  const bytes = readFileSync(join(DIST, rel))
  const signature = bytes.subarray(0, 4).toString('hex')
  const width = bytes.readUInt32BE(16)
  const height = bytes.readUInt32BE(20)
  if (signature !== '89504e47') fail(`${rel} 不是 PNG 文件（可执行 node scripts/build-icons.mjs 重新生成）`)
  if (width !== Number(size) || height !== Number(size)) {
    fail(`${rel} 尺寸为 ${width}x${height}，应为 ${size}x${size}`)
  }
}

// MV3 扩展页 CSP 禁止 eval / new Function
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((entry) => {
      const full = join(dir, entry.name)
      return entry.isDirectory() ? walk(full) : [full]
    })
}

const distFiles = walk(DIST)
for (const file of distFiles.filter((f) => f.endsWith('.js'))) {
  const text = readFileSync(file, 'utf8')
  if (/\beval\(|new Function\(/.test(text)) {
    fail(`${relative(DIST, file)} 中存在 eval / new Function，不符合 MV3 CSP 要求`)
  }
}
console.log('✓ 校验通过：manifest 引用、资源路径、图标尺寸均正常')

// ---------- 3. 生成 zip（纯 Node 实现，无第三方依赖） ----------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n += 1) {
    let c = n
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function buildZip(entries) {
  const now = new Date()
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()

  const localChunks = []
  const centralChunks = []
  let offset = 0

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8')
    const compressed = deflateRawSync(data, { level: 9 })
    const crc = crc32(data)

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0) // 本地文件头签名
    local.writeUInt16LE(20, 4) // 解压所需版本
    local.writeUInt16LE(0x0800, 6) // UTF-8 文件名标记
    local.writeUInt16LE(8, 8) // deflate 压缩
    local.writeUInt16LE(dosTime, 10)
    local.writeUInt16LE(dosDate, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(compressed.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    local.writeUInt16LE(0, 28)
    localChunks.push(local, nameBuf, compressed)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0) // 中央目录签名
    central.writeUInt16LE(20, 4) // 制作版本
    central.writeUInt16LE(20, 6) // 解压所需版本
    central.writeUInt16LE(0x0800, 8)
    central.writeUInt16LE(8, 10)
    central.writeUInt16LE(dosTime, 12)
    central.writeUInt16LE(dosDate, 14)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(compressed.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(nameBuf.length, 28)
    central.writeUInt32LE(offset, 42) // 本地文件头偏移
    centralChunks.push(central, nameBuf)

    offset += local.length + nameBuf.length + compressed.length
  }

  const centralBuf = Buffer.concat(centralChunks)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0) // 目录结束签名
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralBuf.length, 12)
  eocd.writeUInt32LE(offset, 16)

  return Buffer.concat([...localChunks, centralBuf, eocd])
}

const entries = distFiles.map((file) => ({
  name: relative(DIST, file).split(sep).join('/'),
  data: readFileSync(file),
}))
const zipBuffer = buildZip(entries)

mkdirSync(RELEASE, { recursive: true })
const zipPath = join(RELEASE, `itab-newtab-chrome-v${manifest.version}.zip`)
writeFileSync(zipPath, zipBuffer)

console.log(
  `✓ 扩展包已生成：release/${relative(RELEASE, zipPath)}（${(statSync(zipPath).size / 1024).toFixed(1)} KB，${entries.length} 个文件）`,
)