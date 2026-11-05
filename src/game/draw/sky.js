import { clamp, visualRand } from '../utils.js'

// 多个尺度的平滑噪声叠在同一个周期内，给云缘和迎光面不同大小的细节。
function turbulence() {
  const seed = { visualSeed: 2026 }
  const field = new Float32Array(256 * 256)
  for (let size = 32; size >= 1; size /= 2) {
    const step = 256 / size
    const weight = size ** .65
    const grid = Float32Array.from({ length: step * step }, () => visualRand(seed, -1, 1))
    for (let y = 0; y < 256; y++) {
      const row = Math.floor(y / size)
      const a = row * step, b = (row + 1) % step * step
      const dy = y % size / size
      for (let x = 0; x < 256; x++) {
        const i = Math.floor(x / size), j = (i + 1) % step
        const dx = x % size / size
        const upper = grid[a + i] * (1 - dx) + grid[a + j] * dx
        const lower = grid[b + i] * (1 - dx) + grid[b + j] * dx
        field[y * 256 + x] += (upper * (1 - dy) + lower * dy) * weight
      }
    }
  }
  return field
}
let noise

// 把一团积云看成许多上升的气泡，求出朝向镜头的云面高度。
// 每团云的光照在较小的网格里计算，漂移轨迹则按场景帧率更新。
function cloudBank(seed, night, offset) {
  const width = 336, height = 176
  const layer = document.createElement('canvas')
  layer.width = width
  layer.height = height
  const paint = layer.getContext('2d')
  if (!paint) return () => {}
  const pixels = paint.createImageData(width, height)
  const z = new Float32Array(width * height)
  const rand = (lo, hi) => visualRand(seed, lo, hi)
  const cells = []
  for (const [cx, cy, radius] of [[63, 107, 32], [97, 93, 46], [148, 59, 39], [162, 100, 52], [213, 108, 34], [250, 128, 22], [284, 137, 13]]) {
    cells.push({ cx, cy, radius, phase: rand(0, 6) })
    for (let i = 0; i < 15; i++) {
      const angle = rand(Math.PI * .78, Math.PI * 2.1)
      const d = radius * rand(.68, 1)
      cells.push({ cx: cx + Math.cos(angle) * d, cy: cy + Math.sin(angle) * d,
        radius: radius * rand(.12, .47), phase: rand(0, 6) })
    }
  }
  let nextUpdate = 0
  function billow(t) {
    z.fill(0)
    for (const { cx, cy, radius, phase } of cells) {
      const p = phase + t * .32
      const x0 = cx + 5 * Math.sin(p)
      const y0 = cy + 5 * Math.cos(p * .83)
      const r = radius * (1 + .09 * Math.sin(p * 1.2))
      for (let y = Math.max(1, Math.floor(y0 - r)); y < Math.min(y0 + r, height - 1); y++) {
        const span = Math.sqrt(Math.max(0, r * r - (y - y0) ** 2))
        for (let x = Math.ceil(x0 - span); x < x0 + span; x++) {
          const i = y * width + x
          z[i] = Math.max(z[i], span * span - (x - x0) ** 2)
        }
      }
    }
    const rgba = pixels.data
    rgba.fill(0)
    const mix = .5 + .5 * Math.sin(t * .24)
    for (let y = 4; y < height - 4; y++) {
      for (let x = 5; x < width - 5; x++) {
        const j = (y << 8) + (x & 255)
        const n = noise[j] * mix + noise[j + 7300] * (1 - mix)
        const i = (y + Math.round(n * .64)) * width + x + Math.round(noise[j + 545] * .75)
        if (!z[i]) continue
        const depth = Math.sqrt(z[i])
        // 侧上方来光。沿光线取两点，云团互相遮挡处偏蓝，薄边透暖光。
        const rim = Math.sqrt(z[i + 3 - width * 3] || 0)
        const shade = Math.sqrt(z[i + 12 - width * 18] || 0)
        const light = clamp(.48 + (depth - rim) * .092 - Math.max(0, shade - depth) * .016
          + .024 * n + (86 - y) * .002 + noise[j + 891] * .009, 0, 1)
        const k = (y * width + x) * 4
        rgba[k] = night ? 24 + 70 * light : 174 + 115 * light
        rgba[k + 1] = night ? 46 + 83 * light : 202 + 58 * light
        rgba[k + 2] = night ? 88 + 92 * light : 224 + 15 * light
        rgba[k + 3] = 253 * Math.min(1, (y - 4) / 9, depth * .14, Math.max(0, (161 - y + n) / 51))
      }
    }
    paint.putImageData(pixels, 0, 0)
  }
  return (ctx, t, x, y, size, direction, alpha) => {
    if (t >= nextUpdate) {
      billow(t)
      // 两岸错开半拍计算光照，避免在同一帧同时更新两片云。
      nextUpdate = (Math.floor(t * 8 + offset) + 1 - offset) / 8
    }
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(direction, 1)
    ctx.globalAlpha = alpha
    ctx.drawImage(layer, -size * .5, -size * .27, size, size * height / width)
    ctx.restore()
  }
}

export function createSky(ctx, { w, h, shore, night }) {
  noise ??= turbulence()
  const seed = { visualSeed: 471 }
  const left = cloudBank(seed, night, 0)
  const right = cloudBank(seed, night, .5)
  const sky = ctx.createLinearGradient(0, 0, 0, shore)
  sky.addColorStop(0, night ? '#061a3b' : '#48b8e0')
  sky.addColorStop(.54, night ? '#224d89' : '#92e1f1')
  sky.addColorStop(.87, night ? '#6485ad' : '#fff4d7')
  sky.addColorStop(1, night ? '#c6847a' : '#ffdcac')
  const glow = ctx.createRadialGradient(.65 * w, .73 * shore, 0, .65 * w, .73 * shore, h * .58)
  glow.addColorStop(0, night ? '#ffe6b626' : '#fffbd77a')
  glow.addColorStop(1, '#fffde600')
  const bank = Math.min(w * .71, 795)
  return (t, mod) => {
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, shore + 1)
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, w, shore + 1)
    if (night) {
      ctx.fillStyle = '#fffcd8'
      for (let i = 1; i <= 95; i++) {
        ctx.globalAlpha = .47 + .29 * Math.cos(i * 3.7 + t * (1 + i % 4 * .3))
        const r = i % 3 * .65 + .75
        ctx.fillRect(w * (i * .618 % 1), shore * (.043 * i % .75), r, r)
      }
      ctx.globalAlpha = 1
    }
    const speed = mod?.id === 'wind' ? 1.8 : 1
    const drift = t * speed
    const opacity = night ? .54 : .95
    // 细长的高云先经过，低云分批从上风口形成，越过两岸后逐渐消散。
    ctx.save()
    ctx.scale(1, .22)
    for (let i = 0; i < 4; i++) {
      const x = ((i * .31 + .25) * w + drift * 14) % (w + 420) - 210
      const y = shore * (.2 + (i * .43) % .51)
      const cloud = i % 2 ? left : right
      cloud(ctx, t, x, y / .22, 330 + i * 32, 1, opacity * .28)
    }
    ctx.restore()
    for (const side of [1, -1]) {
      const x = side === 1 ? 0 : w
      const cloud = side === 1 ? left : right
      const phase = drift / 52 + side * .087
      ctx.save()
      ctx.translate(x + w * .24 * side, shore * .766)
      ctx.scale(1, .61)
      cloud(ctx, t, 64 * Math.sin(phase * 2), 10 * Math.sin(phase * 4), bank * .81, side, opacity * .74)
      ctx.restore()
      for (let i = 0; i < 2; i++) {
        const age = (phase + .5 + i * .5) % 1
        const altitude = (side === 1 ? .53 : .58) - .1 * (age - .5) + i * .052
        const strength = Math.min(1, age * 3.6, (1 - age) * 3.6)
        cloud(ctx, t, x + w * .13 * side + (age - .5) * bank * .54,
          shore * altitude, bank * (1 - i * .12), side, opacity * strength)
      }
    }
  }
}
