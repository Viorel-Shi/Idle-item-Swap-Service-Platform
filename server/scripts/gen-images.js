// 生成内置图片资源（无需任何第三方依赖）
// - 首页物品占位图 server/public/placeholders/img-1..12.png
// - 用户头像         server/public/placeholders/avatar-*.png
// - App Logo         server/public/placeholders/logo.png
// - TabBar 图标      frontend/static/tabbar/*.png
// - Electron 图标    electron/build/icon.png / icon.ico
const zlib = require('zlib')
const fs = require('fs')
const path = require('path')

// ---------------- PNG 编码 ----------------
function crc32(buf) {
  let table = crc32.table
  if (!table) {
    table = crc32.table = new Int32Array(256)
    for (let n = 0; n < 256; n++) {
      let c = n
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      table[n] = c
    }
  }
  let c = -1
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ -1) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])))
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

// rgba: Buffer (w*h*4)
function encodePNG(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8  // bit depth
  ihdr[9] = 6  // color type RGBA
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  const idat = zlib.deflateSync(raw, { level: 9 })
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))])
}

function writePNG(file, w, h, rgba) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, encodePNG(w, h, rgba))
  console.log('  ✔ ' + path.relative(process.cwd(), file))
}

// ---------------- 图形工具 ----------------
const lerp = (a, b, t) => a + (b - a) * t
const hex2rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const inCircle = (x, y, cx, cy, r) => (x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r
const inRect = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1
const inRoundRect = (x, y, x0, y0, x1, y1, r) => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false
  const dx = Math.max(x0 + r - x, 0, x - (x1 - r))
  const dy = Math.max(y0 + r - y, 0, y - (y1 - r))
  return dx * dx + dy * dy <= r * r
}
const inTri = (x, y, ax, ay, bx, by, cx, cy) => {
  const s1 = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
  const s2 = (cx - bx) * (y - by) - (cy - by) * (x - bx)
  const s3 = (ax - cx) * (y - cy) - (ay - cy) * (x - cx)
  return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)
}

// 用形状函数在 48x48 坐标系上作画，4 倍超采样抗锯齿
function drawIcon(shapeFn, colorHex) {
  const S = 4
  const size = 48
  const w = size * S
  const h = size * S
  const [r, g, b] = hex2rgb(colorHex)
  const big = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inside = shapeFn(x / S + 0.5 / S, y / S + 0.5 / S)
      const i = (y * w + x) * 4
      big[i] = r; big[i + 1] = g; big[i + 2] = b; big[i + 3] = inside ? 255 : 0
    }
  }
  const out = Buffer.alloc(size * size * 4)
  for (let oy = 0; oy < size; oy++) {
    for (let ox = 0; ox < size; ox++) {
      let rr = 0, gg = 0, bb = 0, aa = 0
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const i = ((oy * S + sy) * w + (ox * S + sx)) * 4
          rr += big[i]; gg += big[i + 1]; bb += big[i + 2]; aa += big[i + 3]
        }
      }
      const n = S * S
      const oi = (oy * size + ox) * 4
      out[oi] = Math.round(rr / n); out[oi + 1] = Math.round(gg / n); out[oi + 2] = Math.round(bb / n); out[oi + 3] = Math.round(aa / n)
    }
  }
  return { size, rgba: out }
}

// TabBar 图标形状
const SHAPES = {
  home: (x, y) => (inTri(x, y, 24, 6, 6, 23, 42, 23) || inRect(x, y, 11, 21, 37, 45)) && !inRect(x, y, 20, 31, 28, 45),
  publish: (x, y) => inCircle(x, y, 24, 24, 15) && !(inRect(x, y, 13.5, 20.5, 34.5, 27.5) || inRect(x, y, 20.5, 13.5, 27.5, 34.5)),
  chat: (x, y) => (inRoundRect(x, y, 8, 9, 40, 33, 7) || inTri(x, y, 11, 32, 24, 32, 11, 43)) &&
    !(inCircle(x, y, 17, 21, 2.3) || inCircle(x, y, 24, 21, 2.3) || inCircle(x, y, 31, 21, 2.3)),
  user: (x, y) => inCircle(x, y, 24, 16.5, 7.5) || (y >= 25 && inCircle(x, y, 24, 38.5, 13.5))
}

const ROOT = path.join(__dirname, '..', '..')
const PLACEHOLDERS = path.join(ROOT, 'server', 'public', 'placeholders')
const TABBAR = path.join(ROOT, 'frontend', 'static', 'tabbar')
const ELECTRON_BUILD = path.join(ROOT, 'electron', 'build')

// 生成全部内置图片资源（幂等，可重复执行；后端启动时会按需自动调用）
function main() {
  generateAll()
}

function generateAll() {
console.log('开始生成图片资源...')

// 1. TabBar 图标
console.log('[1/4] TabBar 图标')
for (const name of Object.keys(SHAPES)) {
  const normal = drawIcon(SHAPES[name], '#9aa0a6')
  writePNG(path.join(TABBAR, name + '.png'), normal.size, normal.size, normal.rgba)
  const active = drawIcon(SHAPES[name], '#ffb300')
  writePNG(path.join(TABBAR, name + '-active.png'), active.size, active.size, active.rgba)
}

// 2. 物品占位图（渐变方块）
console.log('[2/4] 物品占位图')
const palettes = [
  ['#ffe259', '#ffa751'], ['#a1c4fd', '#c2e9fb'], ['#fbc2eb', '#a6c1ee'], ['#84fab0', '#8fd3f4'],
  ['#fccb90', '#d57eeb'], ['#e0c3fc', '#8ec5fc'], ['#f6d365', '#fda085'], ['#96fbc4', '#f9f586'],
  ['#fdcbf1', '#e6dee9'], ['#89f7fe', '#66a6ff'], ['#ffe29f', '#ffa99f'], ['#d4fc79', '#96e6a1']
]
for (let i = 0; i < palettes.length; i++) {
  const W = 600, H = 600
  const [c1, c2] = palettes[i].map(hex2rgb)
  const rgba = Buffer.alloc(W * H * 4)
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1)
    const r = Math.round(lerp(c1[0], c2[0], t))
    const g = Math.round(lerp(c1[1], c2[1], t))
    const b = Math.round(lerp(c1[2], c2[2], t))
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4
      rgba[idx] = r; rgba[idx + 1] = g; rgba[idx + 2] = b; rgba[idx + 3] = 255
    }
  }
  writePNG(path.join(PLACEHOLDERS, 'img-' + (i + 1) + '.png'), W, H, rgba)
}

// 3. 头像（圆形 + 浅色底）
console.log('[3/4] 用户头像')
const avatarColors = ['#ffb300', '#4caf50', '#42a5f5', '#ec407a', '#8d6e63', '#7e57c2', '#26a69a']
function makeAvatar(colorHex) {
  const W = 200, H = 200
  const [cr, cg, cb] = hex2rgb(colorHex)
  const rgba = Buffer.alloc(W * H * 4)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4
      if (inCircle(x + 0.5, y + 0.5, 100, 100, 80)) {
        rgba[idx] = cr; rgba[idx + 1] = cg; rgba[idx + 2] = cb
      } else {
        rgba[idx] = Math.round(cr * 0.15 + 255 * 0.85)
        rgba[idx + 1] = Math.round(cg * 0.15 + 255 * 0.85)
        rgba[idx + 2] = Math.round(cb * 0.15 + 255 * 0.85)
      }
      rgba[idx + 3] = 255
    }
  }
  return rgba
}
for (let i = 0; i < avatarColors.length; i++) {
  writePNG(path.join(PLACEHOLDERS, 'avatar-' + (i + 1) + '.png'), 200, 200, makeAvatar(avatarColors[i]))
}
writePNG(path.join(PLACEHOLDERS, 'avatar-default.png'), 200, 200, makeAvatar('#b8bfc7'))

// 4. Logo + Electron 图标
console.log('[4/4] App Logo / Electron 图标')
function makeLogo(size) {
  const [c1, c2] = ['#ffd000', '#ffb300'].map(hex2rgb)
  const rgba = Buffer.alloc(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4
      const t = (x + y) / (2 * (size - 1))
      let r = Math.round(lerp(c1[0], c2[0], t))
      let g = Math.round(lerp(c1[1], c2[1], t))
      let b = Math.round(lerp(c1[2], c2[2], t))
      const inBg = inRoundRect(x + 0.5, y + 0.5, size * 0.06, size * 0.06, size * 0.94, size * 0.94, size * 0.2)
      if (inBg) {
        // 白色"置换"双圆标记
        const c1h = inCircle(x + 0.5, y + 0.5, size * 0.38, size * 0.54, size * 0.16)
        const c2h = inCircle(x + 0.5, y + 0.5, size * 0.62, size * 0.46, size * 0.16)
        if (c1h || c2h) { r = 255; g = 255; b = 255 }
      } else {
        r = g = b = 0
      }
      rgba[idx] = r; rgba[idx + 1] = g; rgba[idx + 2] = b; rgba[idx + 3] = inBg ? 255 : 0
    }
  }
  return rgba
}
const logoSize = 256
const logo = makeLogo(logoSize)
writePNG(path.join(PLACEHOLDERS, 'logo.png'), logoSize, logoSize, logo)
writePNG(path.join(ELECTRON_BUILD, 'icon.png'), logoSize, logoSize, logo)

// ICO（内嵌 PNG）
const pngBuf = encodePNG(logoSize, logoSize, logo)
const header = Buffer.alloc(6)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(1, 4)
const entry = Buffer.alloc(16)
entry[0] = 0; entry[1] = 0; entry[2] = 0; entry[3] = 0
entry.writeUInt16LE(1, 4)
entry.writeUInt16LE(32, 6)
entry.writeUInt32LE(pngBuf.length, 8)
entry.writeUInt32LE(22, 12)
fs.mkdirSync(ELECTRON_BUILD, { recursive: true })
fs.writeFileSync(path.join(ELECTRON_BUILD, 'icon.ico'), Buffer.concat([header, entry, pngBuf]))
console.log('  ✔ electron/build/icon.ico')

console.log('全部图片资源生成完毕 ✔')
}

// 直接运行：node scripts/gen-images.js
if (require.main === module) main()

module.exports = { main, generateAll }
