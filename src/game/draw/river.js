import { visualRand } from '../utils.js'

const currents = {
  lake:   { drift: 2, speed: .48, roughness: .42 },
  stream: { drift: 19, speed: 1.12, roughness: .75 },
  river:  { drift: 51, speed: 1.58, roughness: 1.24 },
  sea:    { drift: 11, speed: 1.26, roughness: 1.68 },
}

// 波峰有固定的初相和间距。水流只改变相位，不使用对局的随机序列。
const seed = { visualSeed: 1729 }
const samples = Array.from({ length: 640 }, () => ({
  u: visualRand(seed, 0, 1),
  v: visualRand(seed, 0, 1),
  phase: visualRand(seed, 0, 2 * Math.PI),
  size: visualRand(seed, .4, 1.6),
}))

// 每帧只从主画布复制一次刚画好的岸景，避免反复在同一块画布上读写。
const mirrors = new WeakMap()
function reflect(ctx, { w, h, shore }, depth, t, chop) {
  let mirror = mirrors.get(ctx)
  if (!mirror) {
    mirror = document.createElement('canvas').getContext('2d', { alpha: false })
    if (!mirror) return
    mirrors.set(ctx, mirror)
  }
  const sheet = mirror.canvas
  const width = Math.min(ctx.canvas.width, Math.ceil(w * .7))
  const sy = ctx.canvas.height / h
  const height = Math.ceil(depth * Math.min(.8, sy))
  if (sheet.width !== width) sheet.width = width
  if (sheet.height !== height) sheet.height = height
  mirror.setTransform(1, 0, 0, -1, 0, height)
  mirror.drawImage(ctx.canvas, 0, (shore - depth) * sy, ctx.canvas.width, depth * sy,
    0, 0, width, height)

  // 近岸波长和起伏都更大。叠加两组传播方向不同的波，分段打散屋檐倒影。
  for (let y = 0; y < depth; ) {
    const z = y / depth
    const dy = Math.max(depth / height, 1.25 + z * 5)
    const wave = Math.sqrt(y + 16) * 5
    const crest = Math.sin(wave - t * 2) + .52 * Math.sin(wave * 2.67 + t * 3.1)
    const slope = Math.min(24, y * .16) * chop
    const from = Math.min(depth - dy, y + slope * crest) * height / depth
    const drift = (1 + 3 * z) * Math.cos(wave * 1.4 - t * 2.5)
    ctx.globalAlpha = .83 * Math.exp(-z * 3.9)
    ctx.drawImage(sheet, 0, from, width, dy * height / depth, drift - 4, y, w + 8, dy + .4)
    const x = (.38 + .34 * Math.sin(7.3 * wave)) * w
    const offset = slope * Math.sin(3.3 * wave - t * 3) * height / depth
    const row = Math.min(height - 1, Math.max(0, from + offset))
    ctx.drawImage(sheet, x * width / w, row, width * .23, 1,
      x - drift, y, w * .23, dy * .64)
    y += dy
  }
  ctx.globalAlpha = 1
}

function stroke(ctx, x, y, radius, thickness) {
  ctx.beginPath()
  ctx.moveTo(x - radius, y)
  ctx.quadraticCurveTo(x, y - thickness, x + radius, y)
  ctx.quadraticCurveTo(x - radius * .3, y + thickness * 1.4, x - radius, y)
  ctx.fill()
}

function wavelets(ctx, w, depth, t, chop, night, drift) {
  const light = night ? '#65bbdf' : '#edffe4'
  const shade = night ? '#021735' : '#096e70'
  const count = Math.min(samples.length, w * depth / 720)
  for (let i = 0; i < count; i++) {
    const { u, v, phase, size } = samples[i]
    const z = v ** 1.6
    const a = phase - t * (1 + size * .7)
    // 近处流过得快，离开视野后再从上游出现。
    const center = drift ? (w * u + 60 + drift * (.4 + z)) % (w + 120) - 60 : w * u
    const x = center + (5 + 8 * z) * Math.cos(a)
    const y = depth * z + (1 + 3 * z) * Math.sin(a)
    const lift = Math.sin(x * .05 + y * .36 - t * 2) * .5 + .5
    ctx.fillStyle = i % 3 ? light : shade
    ctx.globalAlpha = (.07 + lift * .21) * chop
    stroke(ctx, x, y, (7 + 20 * z) * size, .6 + z * 2.6)
  }
}

// 不同波峰轮流接到光，日光在近处铺开，灯芯的倒影短而窄。
function glimmer(ctx, x, length, spread, t, lamp) {
  ctx.fillStyle = lamp ? '#ffbe58' : '#ffffe6'
  const count = lamp ? 42 : 180
  for (let i = 0; i < count; i++) {
    const { u, v, phase, size } = samples[(i + Math.floor(x)) % samples.length]
    const z = v * v
    const a = phase + t * (1.6 + size)
    const shine = .5 + .5 * Math.sin(a)
    const dx = (u - .5) * spread * (.43 + z) + (3 + z * 6) * Math.cos(a)
    const y = length * z + 1.8 * Math.sin(a * 1.4)
    ctx.globalAlpha = (.18 + shine * .82) * (lamp ? 1 - z : 1)
    stroke(ctx, x + dx, y, (1.6 + shine * 6) * size, .8 + size)
  }
}

function rings(ctx, w, depth, t, rain, night) {
  ctx.strokeStyle = night ? '#b5e7ff' : '#f8ffe2'
  for (let i = 0; i < (rain ? 40 : 3); i++) {
    const { u, v, phase } = samples[i]
    const cycle = rain ? 1.4 : 8
    const age = (t + phase) % cycle
    const drift = samples[(i + Math.floor((t + phase) / cycle)) % samples.length]
    const x = (u + drift.u) % 1 * w
    const z = .14 + .8 * ((v + drift.v) % 1)
    for (const delay of [0, rain ? .15 : .42]) {
      const p = (age - delay) / (rain ? .98 : 2.7)
      if (p <= 0 || p >= 1) continue
      const r = 2 + p * (rain ? 22 : 76) * (.48 + z)
      ctx.globalAlpha = .65 * (1 - p)
      ctx.lineWidth = .6 + z
      ctx.beginPath()
      ctx.ellipse(x + 5 * p, z * depth, r, r * (.08 + .15 * z), 0, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
}

export function drawRiver(ctx, scene, t, wind, rain, waterId) {
  const { w, h, shore, night } = scene
  const depth = h - shore
  const { drift = 0, speed = 1, roughness = 1 } = currents[waterId] ?? {}
  const waveTime = t * speed
  const chop = (.86 + .52 * Math.abs(wind(w * .6)) + (rain ? .2 : 0)) * roughness
  ctx.save()
  ctx.translate(0, shore)
  ctx.beginPath()
  ctx.rect(0, 0, w, depth)
  ctx.clip()
  const water = ctx.createLinearGradient(0, 0, 0, depth)
  water.addColorStop(0, night ? '#18436b' : '#8fd2c1')
  water.addColorStop(.42, night ? '#0c4668' : '#50b9b0')
  water.addColorStop(1, night ? '#05233e' : '#1c8d95')
  ctx.fillStyle = water
  ctx.fillRect(0, 0, w, depth)
  reflect(ctx, scene, depth, waveTime, chop)

  const sheen = ctx.createLinearGradient(0, 0, w, 0)
  sheen.addColorStop(0, '#022c3b66')
  sheen.addColorStop(.42, '#05787a00')
  sheen.addColorStop(.65, night ? '#227cc032' : '#c4fbff7a')
  sheen.addColorStop(.88, '#05787a00')
  sheen.addColorStop(1, '#022c3b55')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, w, depth)
  wavelets(ctx, w, depth, waveTime, chop, night, t * drift)
  if (night) {
    for (const x of [.06, .21, .29, .4, .49, .6, .72, .83, .94]) {
      glimmer(ctx, x * w, depth * (x === .6 ? 1 : .56), 42, waveTime, true)
    }
  } else if (!rain) {
    glimmer(ctx, w * .65, depth, w * .2, waveTime, false)
  }
  rings(ctx, w, depth, t, rain, night)
  ctx.restore()
}
