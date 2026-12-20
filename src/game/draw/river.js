import { visualRand } from '../utils.js'
import { currents } from '../environment/water.js'
import { emberLight } from './atmosphere.js'
import { mixColor, mixPalette } from './color.js'
import { renderWebGLWater } from './webglOptics.js'

// 远岸、河心、近水。雪天和深秋从天色里透出不同的底色。
const daytime = {
  spring: ['#ade2cf', '#66c4b4', '#288d87'],
  summer: ['#8fd2c1', '#50b9b0', '#1c8d95'],
  autumn: ['#e9c47e', '#80b4a1', '#347b82'],
  winter: ['#c9e2e9', '#80b6d3', '#396b8a'],
}
const midnight = ['#18436b', '#0c4668', '#05233e']
const sunrise = ['#ffd997', '#dfaba0', '#527a90']
const sunset = ['#ffad67', '#c47468', '#484f79']
const overcastDay = ['#a2bbc4', '#698fa1', '#385b6d']
const overcastNight = ['#263e5a', '#14324d', '#081c32']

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

function wavelets(ctx, w, depth, t, chop, darkness, drift) {
  const light = mixColor('#edffe4', '#65bbdf', darkness)
  const shade = mixColor('#096e70', '#021735', darkness)
  const count = Math.min(samples.length, w * depth / 720)
  for (let i = 0; i < count; i++) {
    const { u, v, phase, size } = samples[i]
    const z = v ** 1.6
    const a = phase - t * (1 + size * .7)
    // 近处流过得快，离开视野后再从上游出现。
    const progress = (w * u + 60 + drift * (.4 + z)) / (w + 120)
    const center = (progress - Math.floor(progress)) * (w + 120) - 60
    const x = center + (5 + 8 * z) * Math.cos(a)
    const y = depth * z + (1 + 3 * z) * Math.sin(a)
    const lift = Math.sin(x * .05 + y * .36 - t * 2) * .5 + .5
    ctx.fillStyle = i % 3 ? light : shade
    ctx.globalAlpha = (.07 + lift * .21) * chop
    stroke(ctx, x, y, (7 + 20 * z) * size, .6 + z * 2.6)
  }
}

// 每道波只映出月面这一行受光的部分。水中上下颠倒，左右仍与天上的盈亏一致。
function moonReflection(ctx, { w, h, sun }, depth, t, chop) {
  const radius = Math.min(w, h) * .037
  const step = radius / 13
  const side = sun.waning ? -1 : 1
  const sin = Math.sin(sun.tilt), cos = Math.cos(sun.tilt)
  ctx.fillStyle = '#d9efff'
  // 先按月面倾角把亮部投到水里，再让水波打散每一行。
  for (let i = -12; i <= 12; i++) {
    const wave = i * 1.7 - t * 2.4
    const lift = Math.sin(wave) + .45 * Math.cos(i * 3.8 + t * 3.2)
    const half = Math.sqrt(1 - (i / 13) ** 2) * radius
    const lit = half * sun.light
    const shift = (half - lit) * (1 - sun.light)
    const x = sun.x + side * (half - lit + step * i * sin * (1 - sun.light)) * cos + lift * chop * radius * .15
    const y = depth * .54 + step * (i * (1.1 - .5 * (1 - cos)) + .37 * lift) - shift * sin
    ctx.globalAlpha = sun.visibility * (.5 + .22 * lift)
    stroke(ctx, x, y, lit * (1 + .08 * chop * lift), step * 1.1)
  }
}

// 不同波峰轮流接到光，日光在近处铺开，灯芯的倒影短而窄。
function glimmer(ctx, x, length, spread, t, color, intensity, lamp = false) {
  ctx.fillStyle = color
  const count = lamp ? 42 : 180
  // 日月移动时固定点列，避免反光每跨过一个像素都重新排列。
  const offset = lamp ? Math.floor(x) : 0
  for (let i = 0; i < count; i++) {
    const { u, v, phase, size } = samples[(i + offset) % samples.length]
    const z = v * v
    const a = phase + t * (1.6 + size)
    const shine = .5 + .5 * Math.sin(a)
    const dx = (u - .5) * spread * (.43 + z) + (3 + z * 6) * Math.cos(a)
    const y = length * z + 1.8 * Math.sin(a * 1.4)
    ctx.globalAlpha = intensity * (.18 + shine * .82) * (lamp ? 1 - z : 1)
    stroke(ctx, x + dx, y, (1.6 + shine * 6) * size, .8 + size)
  }
}

function rings(ctx, w, depth, t, rain, intensity) {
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
      ctx.globalAlpha = .65 * (1 - p) * intensity
      ctx.lineWidth = .6 + z
      ctx.beginPath()
      ctx.ellipse(x + 5 * p, z * depth, r, r * (.08 + .15 * z), 0, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
}

// 观景时按相邻两帧的平均流速推进波峰和横向漂移。时钟由视图保存，缩放时不重置。
function advanceWaves(clock, t, { speed, drift }) {
  if (clock.time == null || t < clock.time) {
    // 从首页快览接续，快览的波速为 1，没有额外的水流漂移。
    clock.waveTime = t
    clock.travel = 0
  } else {
    const dt = t - clock.time
    clock.waveTime += dt * (clock.speed + speed) / 2
    clock.travel += dt * (clock.drift + drift) / 2
  }
  clock.time = t
  clock.speed = speed
  clock.drift = drift
}

export function drawRiver(ctx, scene, t, wind, clock) {
  const { w, h, shore, hour, darkness, sun, cloudCover, rain: rainfall, waterId,
    season, nextSeason, seasonMix } = scene
  const depth = h - shore
  const { drift = 0, speed = 1, roughness = 1 } = scene.current ?? currents[waterId] ?? {}
  let waveTime, travel
  if (scene.current) {
    clock ??= scene.waveClock ??= {}
    advanceWaves(clock, t, scene.current)
    waveTime = clock.waveTime
    travel = clock.travel
  } else {
    if (clock) clock.time = null
    waveTime = t * speed
    travel = t * drift
  }
  const chop = (.68 + .8 * Math.abs(wind(w * .6)) + .2 * rainfall) * roughness
  ctx.save()
  ctx.translate(0, shore)
  ctx.beginPath()
  ctx.rect(0, 0, w, depth)
  ctx.clip()
  const twilight = 4 * darkness * (1 - darkness)
  const day = mixPalette(daytime[season], daytime[nextSeason], seasonMix)
  const clear = mixPalette(day, midnight, darkness)
  const sky = mixPalette(clear, hour < 12 ? sunrise : sunset, Math.max(twilight, emberLight(scene)))
  const colors = mixPalette(sky, mixPalette(overcastDay, overcastNight, darkness), cloudCover)
  const water = ctx.createLinearGradient(0, 0, 0, depth)
  water.addColorStop(0, colors[0])
  water.addColorStop(.42, colors[1])
  water.addColorStop(1, colors[2])
  ctx.fillStyle = water
  ctx.fillRect(0, 0, w, depth)
  const driftFlow = travel + 23 * (scene.windTravel ?? 0)
  if (!renderWebGLWater(ctx, scene, depth, t, waveTime, chop, driftFlow)) {
    reflect(ctx, scene, depth, waveTime, chop)
  }

  const sheen = ctx.createLinearGradient(0, 0, w, 0)
  sheen.addColorStop(0, '#022c3b66')
  sheen.addColorStop(.42, '#05787a00')
  sheen.addColorStop(.88, '#05787a00')
  sheen.addColorStop(1, '#022c3b55')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, w, depth)
  wavelets(ctx, w, depth, waveTime, chop, darkness, travel + 23 * (scene.windTravel ?? 0))
  if (sun?.visibility > 0) {
    const color = sun.night ? '#b3e6ff' : mixColor('#ffffda', '#ffc051', twilight)
    const span = Math.min(w * .22, depth * 1.8)
    const glow = ctx.createLinearGradient(sun.x - span, 0, sun.x + span, 0)
    glow.addColorStop(0, color + '00')
    glow.addColorStop(.5, color + '55')
    glow.addColorStop(1, color + '00')
    ctx.globalAlpha = sun.visibility * sun.light * (sun.night ? .46 : .85)
    ctx.fillStyle = glow
    ctx.fillRect(sun.x - span, 0, span * 2, depth)
    if (sun.night) moonReflection(ctx, scene, depth, waveTime, chop)
    glimmer(ctx, sun.x, depth, span * (sun.night ? .53 : .86), waveTime,
      color, sun.visibility * sun.light * (sun.night ? .67 : 1))
  }
  // 强闪电瞬间在河面投下银蓝色短促反光。
  const bolt = scene.natural?.lightning
  if (bolt?.glare > .02) {
    const bx = w * bolt.xFrac
    const flash = ctx.createRadialGradient(bx, depth * .12, 8, bx, depth * .22, w * .44)
    flash.addColorStop(0, '#e3f0ff')
    flash.addColorStop(.5, '#b6d2ff66')
    flash.addColorStop(1, '#9ab8ef00')
    ctx.globalAlpha = bolt.glare
    ctx.fillStyle = flash
    ctx.fillRect(0, 0, w, depth)
    ctx.globalAlpha = 1
  }
  if (darkness > 0) {
    const pulse = scene.natural?.villagePulse
    const lamps = [.06, .21, .29, .4, .49, .6, .72, .83, .94]
    lamps.forEach((x, idx) => {
      // 茶楼（左岸）与桥头（0.6）深夜仍留守灯，其余人家随深夜陆续熄灯。
      const weight = pulse ? pulse.houseLamp(idx, idx === 1 || idx === 5) : darkness
      if (weight <= .04) return
      glimmer(ctx, x * w, depth * (x === .6 ? 1 : .56), 42, waveTime, '#ffbe58', weight, true)
    })
  }
  ctx.strokeStyle = mixColor('#f8ffe2', '#b5e7ff', darkness)
  if (rainfall < 1) rings(ctx, w, depth, t, false, 1 - rainfall)
  if (rainfall > 0) rings(ctx, w, depth, t, true, rainfall)
  ctx.restore()
}
