import { clamp, visualRand } from '../utils.js'
import { mixColor, mixPalette } from './color.js'
import { drawAstronomy, moonFace, moonLight } from './astronomy.js'
import { drawSkyAir, skyColors, stormColors } from './atmosphere.js'

// 前四种颜色由天顶排到河岸，末两种是云团的背光面与受光面。
const daylight = {
  spring: ['#60bada', '#b0e8e8', '#fff0d9', '#ffd4b6', '#b5cfda', '#fff9e9'],
  summer: ['#48b8e0', '#92e1f1', '#fff4d7', '#ffdcac', '#aecae0', '#fffef0'],
  autumn: ['#4fa2d5', '#a2d6ea', '#ffe5ac', '#ffc484', '#b6c3d1', '#fff4d7'],
  winter: ['#689ec6', '#c3ddf1', '#f1ecea', '#f9d9bd', '#9bb7d2', '#ffffff'],
}
const midnight = ['#061a3b', '#224d89', '#6485ad', '#ae7e84', '#182e58', '#5e81b4']
const sunrise = ['#536ca4', '#f2adad', '#ffe196', '#ffba77', '#ac85a0', '#fff3bd']
const sunset = ['#684e92', '#ed7c76', '#ffb351', '#ffdf84', '#95567d', '#ffdb87']
const overcastDay = ['#617f98', '#a2b5c5', '#d4dcd9', '#e2d8c1', '#586d81', '#e7edec']
const overcastNight = ['#071529', '#233248', '#455a72', '#89747b', '#0d1b31', '#516888']
const sunSpan = .24
const homeSpan = .425

function smooth(value) {
  const u = clamp(value, 0, 1)
  return u * u * (3 - 2 * u)
}

// 日月从东岸升起，隔十二小时从对岸落下。河面使用同一组坐标和可见度。
const phaseOffset = { crescent: 8, half: 6, gibbous: 3, full: 0 }
export function celestialPosition({ w, shore, hour, cloudCover, moonPhase, titleScreen, waning = hour < 6 }) {
  const night = hour < 6 || hour >= 18
  // 薄月靠近日出或日落的一侧。越过地平线后淡出，不折回天顶。
  const offset = night ? (phaseOffset[moonPhase] ?? 0) * (waning ? -1 : 1) : 0
  const arc = ((hour + 6) % 12 + offset) * Math.PI / 12
  const altitude = Math.sin(arc)
  const horizon = night ? Math.min(hour < 6 ? 6 - hour : hour - 18, 1) : 1
  const spread = titleScreen ? homeSpan : night ? .36 : sunSpan
  // 让中天的日月从题字上方掠过，东西两侧的水面倒影仍与日月对齐。
  const height = titleScreen ? .84 * altitude * (1 + .4 * (1 - altitude ** 2)) : .79 * altitude
  return {
    x: w * (.5 - spread * Math.cos(arc)),
    y: shore * (.94 - height),
    night, light: night ? moonLight[moonPhase] ?? 1 : 1,
    visibility: night && moonPhase === 'new' ? 0
      : smooth(horizon) * smooth(altitude / .31) * (1 - smooth((cloudCover - .2) / .74)),
  }
}

function skyPalette(scene, twilight) {
  const { season, nextSeason, seasonMix, hour, darkness, cloudCover } = scene
  const day = mixPalette(daylight[season], daylight[nextSeason], seasonMix)
  const clear = mixPalette(day, midnight, darkness)
  const lit = mixPalette(clear, hour < 12 ? sunrise : sunset, twilight)
  return mixPalette(lit, mixPalette(overcastDay, overcastNight, darkness), cloudCover)
}

function glow(ctx, x, y, radius, color, opacity) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius)
  halo.addColorStop(0, color)
  halo.addColorStop(.42, color + '70')
  halo.addColorStop(1, color + '00')
  ctx.globalAlpha = opacity
  ctx.fillStyle = halo
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
  ctx.globalAlpha = 1
}

function stars(ctx, { w, shore, darkness, cloudCover }, t, starry) {
  const brightness = smooth((darkness - .36) / .64) * (1 - cloudCover) ** 2
  if (brightness <= 0) return
  ctx.fillStyle = '#fffcd8'
  for (let i = 1; i <= (starry ? 175 : 95); i++) {
    ctx.globalAlpha = brightness * (.62 + .3 * Math.cos(i * 3.7 + t * (1 + i % 4 * .3)))
    const r = i % 3 * .65 + .75
    const x = w * (i * .618 % 1)
    const y = shore * (.043 * i % .75)
    ctx.fillRect(x, y, r, r)
    if (i % 17 === 0) {
      ctx.fillRect(x - 3, y + .5, 8, 1)
      ctx.fillRect(x + .5, y - 3, 1, 8)
    }
  }
  ctx.globalAlpha = 1
}

function orb(ctx, scene, r, twilight) {
  const { x, y, night, visibility, light } = scene.sun
  if (visibility <= 0) return
  const edge = night ? '#b2d5f5' : mixColor('#ffdc70', '#ff853a', twilight)
  glow(ctx, x, y, r * (night ? 4 : 6), night ? '#96caff' : '#ffe680', visibility * light * (night ? .34 : .64))
  glow(ctx, x, y, r * 1.85, edge, visibility * light * (night ? .42 : .85))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r, r)
  if (night && light < 1) {
    // 月亮的背光面遮挡星星，也隔开月牙和周围的辉光。
    ctx.globalAlpha = visibility
    ctx.fillStyle = mixColor('#565d85', '#19345a', scene.darkness)
    ctx.beginPath()
    ctx.arc(0, 0, 1, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = visibility
  const face = night ? ctx.createRadialGradient(.29, -.37, .08, 0, 0, 1.08)
    : ctx.createLinearGradient(0, -1, 0, 1)
  face.addColorStop(0, night ? '#faffff' : '#fffff2')
  face.addColorStop(.62, night ? '#e1f1ff' : mixColor('#fff9b5', '#ffcb65', twilight))
  face.addColorStop(1, edge)
  ctx.fillStyle = face
  ctx.beginPath()
  if (night) moonFace(ctx, scene)
  else ctx.arc(0, 0, 1, 0, Math.PI * 2)
  ctx.fill()
  if (night) {
    ctx.clip()
    ctx.fillStyle = '#497caf49'
    for (const [cx, cy, size] of [[-.44, -.3, .23], [-.18, -.48, .15], [-.58, .04, .09],
      [.38, .2, .17], [.21, .36, .1], [.63, -.29, .1], [-.24, .65, .065]]) {
      ctx.beginPath()
      ctx.arc(cx, cy, size, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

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
function cloudBank(seed, offset) {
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
  function billow(t, palette) {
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
    const shadow = parseInt(palette[4].slice(1), 16)
    const bright = parseInt(palette[5].slice(1), 16)
    const red = shadow >> 16, green = (shadow >> 8) & 255, blue = shadow & 255
    const dr = (bright >> 16) - red, dg = ((bright >> 8) & 255) - green, db = (bright & 255) - blue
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
        rgba[k] = red + dr * light
        rgba[k + 1] = green + dg * light
        rgba[k + 2] = blue + db * light
        rgba[k + 3] = 253 * Math.min(1, (y - 4) / 9, depth * .14, Math.max(0, (161 - y + n) / 51))
      }
    }
    paint.putImageData(pixels, 0, 0)
  }
  return (t, palette) => {
    if (t >= nextUpdate || t < nextUpdate - .125) {
      billow(t, palette)
      // 两岸错开半拍计算光照，避免在同一帧同时更新两片云。
      nextUpdate = (Math.floor(t * 8 + offset) + 1 - offset) / 8
    }
    return layer
  }
}

function cloud(ctx, layer, x, y, size, direction, alpha) {
  if (!layer || alpha <= 0) return
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(direction, 1)
  ctx.globalAlpha = alpha
  ctx.drawImage(layer, -size * .5, -size * .27, size, size * layer.height / layer.width)
  ctx.restore()
}

export function createSky(ctx, scene) {
  noise ??= turbulence()
  const { w, h, shore } = scene
  const seed = { visualSeed: 471 }
  const leftBank = cloudBank(seed, 0)
  const rightBank = cloudBank(seed, .5)
  const bank = Math.min(w * .71, 795)
  let drift = 0, last = 0
  return (t, mod) => {
    const { hour, darkness, cloudCover, windStrength } = scene
    const twilight = 1 - smooth(Math.abs(hour - (hour < 12 ? 6 : 18)) / 2.8)
    const palette = skyColors(skyPalette(scene, twilight), scene)
    const sky = ctx.createLinearGradient(0, 0, 0, shore)
    sky.addColorStop(0, palette[0])
    sky.addColorStop(.54, palette[1])
    sky.addColorStop(.87, palette[2])
    sky.addColorStop(1, palette[3])
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, shore + 1)
    stars(ctx, scene, t, mod?.stars)
    drawAstronomy(ctx, scene, t)
    if (twilight > 0) {
      // 太阳还在山后时，霞光已经照到同一侧的云底。
      const horizon = .5 + (hour < 12 ? -1 : 1) * (scene.titleScreen ? homeSpan : sunSpan)
      glow(ctx, w * horizon, shore * .79, h * .72, '#ffda82', twilight * (1 - cloudCover) * .8)
    }
    const position = scene.sun
    const radius = Math.min(w, h) * .04
    if (scene.quiet && position.visibility > 0) {
      // 微亮的天空从日月一侧渐变到背光一侧。
      glow(ctx, position.x, position.y, Math.min(w, h) * .64,
        position.night ? '#859bfa' : '#ffefb5', position.visibility * position.light * .21)
    }
    const size = position.night ? (mod?.moon ? 1.45 : 1) : 1 + .28 * twilight
    orb(ctx, scene, radius * size, twilight)
    // 对风速积分，阵风开始和结束时云的位置保持连续。
    drift += (t - last) * (1 + windStrength)
    last = t
    const left = leftBank(t, stormColors(palette, scene))
    const right = rightBank(t, palette)
    const opacity = .89 - darkness * .38 + .1 * cloudCover
    // 细长的高云先经过，低云分批从上风口形成，越过两岸后逐渐消散。
    ctx.save()
    ctx.scale(1, .22)
    for (let i = 0; i < 4; i++) {
      const x = ((i * .31 + .25) * w + drift * 14) % (w + 420) - 210
      const y = shore * (.2 + (i * .43) % .51)
      cloud(ctx, i % 2 ? left : right, x, y / .22, 330 + i * 32, 1, opacity * .28)
    }
    ctx.restore()
    if (cloudCover > .1) {
      // 阴天时，云帘从更高的一层铺过来，留出几处薄云透光。
      for (let i = 0; i < 3; i++) {
        const x = w * (.14 + i * .36) + Math.sin(drift * .036 + i) * 76
        cloud(ctx, i % 2 ? right : left, x, shore * (.25 + .13 * Math.sin(i + drift * .06)),
          Math.max(bank, .63 * w), i % 2 ? -1 : 1, (cloudCover - .1) * .64)
      }
    }
    // 晴天让低空日月所在的云层透光。天体经过中线时，两岸的云量自然衔接。
    const through = position.visibility * (1 - cloudCover) * smooth((position.y / shore - .18) / .37)
    for (const side of [1, -1]) {
      const x = side === 1 ? 0 : w
      const layer = side === 1 ? left : right
      const phase = drift / 52 + side * .087
      const bankAlpha = opacity * (1 - .76 * through * smooth((.5 - position.x / w) * side * 5))
      ctx.save()
      ctx.translate(x + w * .24 * side, shore * .766)
      ctx.scale(1, .61)
      cloud(ctx, layer, 64 * Math.sin(phase * 2), 10 * Math.sin(phase * 4), bank * .81, side, bankAlpha * (scene.quiet ? .12 : .74))
      ctx.restore()
      for (let i = 0; i < 2; i++) {
        const age = (phase + .5 + i * .5) % 1
        const altitude = (side === 1 ? .53 : .58) - .1 * (age - .5) + i * .052
        const strength = Math.min(1, age * 3.6, (1 - age) * 3.6)
        cloud(ctx, layer, x + w * .13 * side + (age - .5) * bank * .54,
          shore * altitude, bank * (1 - i * .12), side, bankAlpha * strength * (scene.quiet ? .78 : 1))
      }
    }
    drawSkyAir(ctx, scene, t)
    // 云在日月之前。云边只透出暖光，日轮不会盖住云头。
    if (!position.night && position.visibility > 0) {
      glow(ctx, position.x, position.y, radius * 2.9, '#fff2a6', position.visibility * .36)
    }
  }
}
