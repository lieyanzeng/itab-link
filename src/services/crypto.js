/**
 * 加密工具纯计算服务：Base64 / URL 编解码与 MD2 / MD4 / MD5 摘要。
 * 文本统一按 UTF-8 字节处理；MD2 / MD4 / MD5 浏览器 Web Crypto 不支持，按 RFC 1319 / 1320 / 1321 实现。
 */

const encoder = new TextEncoder()

/** 文本 → UTF-8 字节 */
function utf8Bytes(text) {
  return encoder.encode(text)
}

/** 32 位无符号循环左移 */
function rotl(value, shift) {
  return ((value << shift) | (value >>> (32 - shift))) >>> 0
}

/** MD4 / MD5 共用消息填充：0x80 + 补零到 56 字节 + 小端 64 位比特长度 */
function padMessage(bytes) {
  const bitLength = bytes.length * 8
  const paddedLength = Math.ceil((bytes.length + 9) / 64) * 64
  const padded = new Uint8Array(paddedLength)
  padded.set(bytes)
  padded[bytes.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(paddedLength - 8, bitLength >>> 0, true)
  view.setUint32(paddedLength - 4, Math.floor(bitLength / 0x100000000), true)
  return padded
}

/** 32 位字 → 小端十六进制字符串 */
function wordToHexLE(word) {
  return [word & 0xff, (word >>> 8) & 0xff, (word >>> 16) & 0xff, (word >>> 24) & 0xff]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

/** 字节数组 → 十六进制字符串 */
function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** Base64 编码（UTF-8 文本） */
export function base64Encode(text) {
  const bytes = utf8Bytes(text)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

/** Base64 解码（兼容省略补位与 URL 安全字符，输出按 UTF-8 解码） */
export function base64Decode(text) {
  const normalized = text.trim().replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  if (!normalized) throw new Error('请输入需要解码的 Base64 文本')
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized) || normalized.length % 4 === 1) {
    throw new Error('Base64 解码失败：输入不是有效的 Base64 文本')
  }
  let binary
  try {
    binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))
  } catch (error) {
    throw new Error('Base64 解码失败：输入不是有效的 Base64 文本')
  }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch (error) {
    throw new Error('Base64 解码失败：结果不是有效的 UTF-8 文本')
  }
}

/** URL 编码（encodeURIComponent） */
export function urlEncode(text) {
  try {
    return encodeURIComponent(text)
  } catch (error) {
    throw new Error('URL 编码失败：文本包含无效字符')
  }
}

/** URL 解码（decodeURIComponent） */
export function urlDecode(text) {
  try {
    return decodeURIComponent(text)
  } catch (error) {
    throw new Error('URL 解码失败：输入不是有效的 URL 编码文本')
  }
}

/** MD2 替换盒（RFC 1319 附录） */
const MD2_SBOX = [
  41, 46, 67, 201, 162, 216, 124, 1, 61, 54, 84, 161, 236, 240, 6, 19,
  98, 167, 5, 243, 192, 199, 115, 140, 152, 147, 43, 217, 188, 76, 130, 202,
  30, 155, 87, 60, 253, 212, 224, 22, 103, 66, 111, 24, 138, 23, 229, 18,
  190, 78, 196, 214, 218, 158, 222, 73, 160, 251, 245, 142, 187, 47, 238, 122,
  169, 104, 121, 145, 21, 178, 7, 63, 148, 194, 16, 137, 11, 34, 95, 33,
  128, 127, 93, 154, 90, 144, 50, 39, 53, 62, 204, 231, 191, 247, 151, 3,
  255, 25, 48, 179, 72, 165, 181, 209, 215, 94, 146, 42, 172, 86, 170, 198,
  79, 184, 56, 210, 150, 164, 125, 182, 118, 252, 107, 226, 156, 116, 4, 241,
  69, 157, 112, 89, 100, 113, 135, 32, 134, 91, 207, 101, 230, 45, 168, 2,
  27, 96, 37, 173, 174, 176, 185, 246, 28, 70, 97, 105, 52, 64, 126, 15,
  85, 71, 163, 35, 221, 81, 175, 58, 195, 92, 249, 206, 186, 197, 234, 38,
  44, 83, 13, 110, 133, 40, 132, 9, 211, 223, 205, 244, 65, 129, 77, 82,
  106, 220, 55, 200, 108, 193, 171, 250, 36, 225, 123, 8, 12, 189, 177, 74,
  120, 136, 149, 139, 227, 99, 232, 109, 233, 203, 213, 254, 59, 0, 29, 57,
  242, 239, 183, 14, 102, 88, 208, 228, 166, 119, 114, 248, 235, 117, 75, 10,
  49, 68, 80, 180, 143, 237, 31, 26, 219, 153, 141, 51, 159, 17, 131, 20,
]

/** MD2 单块压缩：48 字节缓冲（状态 + 消息块 + 异或块）做 18 轮置换 */
function md2Transform(state, block) {
  const x = new Uint8Array(48)
  for (let i = 0; i < 16; i += 1) {
    x[i] = state[i]
    x[i + 16] = block[i]
    x[i + 32] = state[i] ^ block[i]
  }
  let t = 0
  for (let round = 0; round < 18; round += 1) {
    for (let i = 0; i < 48; i += 1) {
      x[i] ^= MD2_SBOX[t]
      t = x[i]
    }
    t = (t + round) & 0xff
  }
  state.set(x.subarray(0, 16))
}

/** MD2 摘要（RFC 1319，输出 32 位十六进制） */
export function md2(text) {
  const bytes = utf8Bytes(text)
  const padLength = 16 - (bytes.length % 16)
  const padded = new Uint8Array(bytes.length + padLength)
  padded.set(bytes)
  padded.fill(padLength, bytes.length)

  const checksum = new Uint8Array(16)
  let last = 0
  for (let offset = 0; offset < padded.length; offset += 16) {
    for (let i = 0; i < 16; i += 1) {
      last = checksum[i] ^= MD2_SBOX[padded[offset + i] ^ last]
    }
  }

  const state = new Uint8Array(16)
  for (let offset = 0; offset < padded.length; offset += 16) {
    md2Transform(state, padded.subarray(offset, offset + 16))
  }
  md2Transform(state, checksum)
  return bytesToHex(state)
}

/** MD4 摘要（RFC 1320，输出 32 位十六进制） */
export function md4(text) {
  const bytes = padMessage(utf8Bytes(text))
  const view = new DataView(bytes.buffer)
  let a0 = 0x67452301
  let b0 = 0xefcdab89
  let c0 = 0x98badcfe
  let d0 = 0x10325476

  const f = (x, y, z) => (x & y) | (~x & z)
  const g = (x, y, z) => (x & y) | (x & z) | (y & z)
  const h = (x, y, z) => x ^ y ^ z

  for (let offset = 0; offset < bytes.length; offset += 64) {
    const words = new Uint32Array(16)
    for (let i = 0; i < 16; i += 1) words[i] = view.getUint32(offset + i * 4, true)
    let a = a0
    let b = b0
    let c = c0
    let d = d0

    // 第一轮：按序取字，a = (a + F(b,c,d) + X[k]) <<< s，左移 3 / 7 / 11 / 19
    for (let i = 0; i < 16; i += 4) {
      a = rotl((a + f(b, c, d) + words[i]) >>> 0, 3)
      d = rotl((d + f(a, b, c) + words[i + 1]) >>> 0, 7)
      c = rotl((c + f(d, a, b) + words[i + 2]) >>> 0, 11)
      b = rotl((b + f(c, d, a) + words[i + 3]) >>> 0, 19)
    }

    // 第二轮：按列取字，加常数 0x5a827999，左移 3 / 5 / 9 / 13
    const round2 = [
      [0, 4, 8, 12],
      [1, 5, 9, 13],
      [2, 6, 10, 14],
      [3, 7, 11, 15],
    ]
    round2.forEach((indexes) => {
      a = rotl((a + g(b, c, d) + words[indexes[0]] + 0x5a827999) >>> 0, 3)
      d = rotl((d + g(a, b, c) + words[indexes[1]] + 0x5a827999) >>> 0, 5)
      c = rotl((c + g(d, a, b) + words[indexes[2]] + 0x5a827999) >>> 0, 9)
      b = rotl((b + g(c, d, a) + words[indexes[3]] + 0x5a827999) >>> 0, 13)
    })

    // 第三轮：按位取字，加常数 0x6ed9eba1，左移 3 / 9 / 11 / 15
    const round3 = [
      [0, 8, 4, 12],
      [2, 10, 6, 14],
      [1, 9, 5, 13],
      [3, 11, 7, 15],
    ]
    round3.forEach((indexes) => {
      a = rotl((a + h(b, c, d) + words[indexes[0]] + 0x6ed9eba1) >>> 0, 3)
      d = rotl((d + h(a, b, c) + words[indexes[1]] + 0x6ed9eba1) >>> 0, 9)
      c = rotl((c + h(d, a, b) + words[indexes[2]] + 0x6ed9eba1) >>> 0, 11)
      b = rotl((b + h(c, d, a) + words[indexes[3]] + 0x6ed9eba1) >>> 0, 15)
    })

    a0 = (a0 + a) >>> 0
    b0 = (b0 + b) >>> 0
    c0 = (c0 + c) >>> 0
    d0 = (d0 + d) >>> 0
  }

  return [a0, b0, c0, d0].map(wordToHexLE).join('')
}

/** MD5 每步循环左移位数 */
const MD5_SHIFTS = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
]

/** MD5 每步常量：floor(2^32 × |sin(i + 1)|) */
const MD5_TABLE = Array.from({ length: 64 }, (_, index) => Math.floor(Math.abs(Math.sin(index + 1)) * 0x100000000) >>> 0)

/** MD5 摘要（RFC 1321，输出 32 位十六进制） */
export function md5(text) {
  const bytes = padMessage(utf8Bytes(text))
  const view = new DataView(bytes.buffer)
  let a0 = 0x67452301
  let b0 = 0xefcdab89
  let c0 = 0x98badcfe
  let d0 = 0x10325476

  for (let offset = 0; offset < bytes.length; offset += 64) {
    const words = new Uint32Array(16)
    for (let i = 0; i < 16; i += 1) words[i] = view.getUint32(offset + i * 4, true)
    let a = a0
    let b = b0
    let c = c0
    let d = d0

    for (let i = 0; i < 64; i += 1) {
      let f
      let g
      if (i < 16) {
        f = (b & c) | (~b & d)
        g = i
      } else if (i < 32) {
        f = (d & b) | (~d & c)
        g = (5 * i + 1) % 16
      } else if (i < 48) {
        f = b ^ c ^ d
        g = (3 * i + 5) % 16
      } else {
        f = c ^ (b | ~d)
        g = (7 * i) % 16
      }
      const sum = (a + f + MD5_TABLE[i] + words[g]) >>> 0
      const next = (b + rotl(sum, MD5_SHIFTS[i])) >>> 0
      a = d
      d = c
      c = b
      b = next
    }

    a0 = (a0 + a) >>> 0
    b0 = (b0 + b) >>> 0
    c0 = (c0 + c) >>> 0
    d0 = (d0 + d) >>> 0
  }

  return [a0, b0, c0, d0].map(wordToHexLE).join('')
}
