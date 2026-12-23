// 生成扩展图标：与 index.html 中 favicon 同一套造型（圆角蓝底 + 四个白点）
// 纯 Node 实现，无第三方依赖：先按 4x4 超采样绘制 RGBA 像素，再手写 PNG 编码
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '../public/icons')
const SIZES = [16, 32, 48, 128]

const BASE = [0x5b, 0x8c, 0xff]
const DOTS = [
  { cx: 24, cy: 24, a: 1 },
  { cx: 40, cy: 24, a: 0.75 },
  { cx: 24, cy: 40, a: 0.75 },
  { cx: 40, cy: 40, a: 0.45 },
]
const DOT_RADIUS = 6
const CORNER = 16 // 圆角半径（64x64 坐标系）

function insideRoundRect(x, y) {
  if (x < 0 || x > 64 || y < 0 || y > 64) return false
  const cx = x < CORNER ? CORNER : x > 64 - CORNER ? 64 - CORNER : x
  const cy = y < CORNER ? CORNER : y > 64 - CORNER ? 64 - CORNER : y
  const dx = x - cx
  const dy = y - cy
  return dx * dx + dy * dy <= CORNER * CORNER
}

/** 返回 64x64 坐标系某点的颜色 [r,g,b]，不在图形内返回 null */
function sample(x, y) {
  if (!insideRoundRect(x, y)) return null
  let [r, g, b] = BASE
  for (const dot of DOTS) {
    const dx = x - dot.cx
    const dy = y - dot.cy
    if (dx * dx + dy * dy <= DOT_RADIUS * DOT_RADIUS) {
      r += (255 - r) * dot.a
      g += (255 - g) * dot.a
      b += (255 - b) * dot.a
    }
  }
  return [r, g, b]
}

function render(size) {
  const rgba = Buffer.alloc(size * size * 4)
  const step = 64 / size
  const sub = 4
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let r = 0
      let g = 0
      let b = 0
      let hit = 0
      for (let sy = 0; sy < sub; sy += 1) {
        for (let sx = 0; sx < sub; sx += 1) {
          const x = (px + (sx + 0.5) / sub) * step
          const y = (py + (sy + 0.5) / sub) * step
          const color = sample(x, y)
          if (!color) continue
          r += color[0]
          g += color[1]
          b += color[2]
          hit += 1
        }
      }
      const offset = (py * size + px) * 4
      if (hit > 0) {
        rgba[offset] = Math.round(r / hit)
        rgba[offset + 1] = Math.round(g / hit)
        rgba[offset + 2] = Math.round(b / hit)
        rgba[offset + 3] = Math.round((hit / (sub * sub)) * 255)
      }
    }
  }
  return rgba
}

// ============ 最小 PNG 编码器（RGBA 8-bit，无滤波） ============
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

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([len, body, crc])
}

function encodePng(size, rgba) {
  const stride = size * 4
  const raw = Buffer.alloc((stride + 1) * size)
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0 // 滤波类型 0（None）
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // 位深
  ihdr[9] = 6 // 颜色类型 RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync(OUT_DIR, { recursive: true })
for (const size of SIZES) {
  const png = encodePng(size, render(size))
  writeFileSync(resolve(OUT_DIR, `icon${size}.png`), png)
  console.log(`icon${size}.png -> ${png.length} bytes`)
}