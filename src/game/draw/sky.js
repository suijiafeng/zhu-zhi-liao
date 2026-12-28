import { clamp, visualRand } from '../utils.js'
import { mixColor, mixPalette } from './color.js'
import { drawAstronomy, drawStars, moonFace } from './astronomy.js'
import { moonHour, moonPhases } from '../environment/astronomy.js'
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

// 日月从东岸升起，隔十二小时从对岸落下。太阳轨高随四季赤纬呈现夏高冬低。
export function celestialPosition({ w, shore, hour: clock, solarHour: hour = clock, cloudCover, moonPhase, lunarPhase = moonPhase, moonOrbit, titleScreen, natural }) {
  const night = hour < 6 || hour >= 18
  // 薄月靠近日出或日落的一侧。越过地平线后淡出，不折回天顶。
  const phase = moonOrbit ?? moonPhases[moonPhase] ?? moonPhases.full
  const arc = (night ? moonHour(hour, phase) : hour - 6) * Math.PI / 12
  const altitude = Math.sin(arc)
  const horizon = night ? Math.min(hour < 6 ? 6 - hour : hour - 18, 1) : 1
  // 日落后的娥眉月和日出前的残月都朝着地平线一侧。
  const tilt = .25 + .48 * (1 - phase.light) + .14 * (1 - altitude)
  const spread = titleScreen ? homeSpan : night ? .36 : sunSpan
  // 让中天的日月从题字上方掠过，太阳按四季赤纬夏高冬低，东西水面倒影仍对齐。
  const decl = night ? 0 : (natural?.sunDeclination ?? 0)
  const baseHeight = titleScreen ? .84 * altitude * (1 + .4 * (1 - altitude ** 2)) : .79 * altitude
  const height = Math.min(.92, baseHeight * (1 + .14 * decl))
  return {
    x: w * (.5 - spread * Math.cos(arc)),
    y: shore * (.94 - height),
    night, tilt, light: night ? phase.light : 1, waning: night && phase.offset < 0,
    visibility: night && lunarPhase === 'new' ? 0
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

function orb(ctx, scene, r, twilight) {
  const { x, y, night, visibility, light } = scene.sun
  if (visibility <= 0) return
  const edge = night ? '#e3f3ff' : mixColor('#ffdc70', '#ff853a', twilight)
  // 光晕随亮面偏移，不在暗面再画一个遮盖天空的实心圆。
  const offset = night ? .79 * r * (1 - light) : 0
  const gx = x + (scene.sun.waning ? -1 : 1) * Math.cos(scene.sun.tilt) * offset
  const gy = y + Math.sin(scene.sun.tilt) * offset
  glow(ctx, gx, gy, r * (night ? 4 : 6), night ? '#a8d6ff' : '#ffe680', visibility * light * (night ? .27 : .64))
  glow(ctx, gx, gy, r * (night ? 1.15 + light : 1.85), edge, visibility * Math.sqrt(light) * (night ? .34 : .85))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r, r)
  ctx.globalAlpha = visibility
  const face = night ? ctx.createRadialGradient(scene.sun.waning ? -.45 : .45, .18, .1, 0, 0, 1.25)
    : ctx.createLinearGradient(0, -1, 0, 1)
  face.addColorStop(0, night ? '#fffde7' : '#fffff2')
  face.addColorStop(.62, night ? '#f5f9ff' : mixColor('#fff9b5', '#ffcb65', twilight))
  face.addColorStop(1, edge)
  ctx.fillStyle = face
  ctx.beginPath()
  if (night) moonFace(ctx, scene.sun)
  else ctx.arc(0, 0, 1, 0, Math.PI * 2)
  ctx.fill()
  if (night) {
    ctx.clip()
    ctx.fillStyle = '#6d8db422'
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

function colorShift(a, b) {
  return Math.max(Math.abs((a >> 16) - (b >> 16)),
    Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)), Math.abs((a & 255) - (b & 255)))
}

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
  const light = new Uint8ClampedArray(width * height)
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
  let nextUpdate = 0, shadow = 0, bright = 0, lastDir = 3, frame = -1
  const slot = offset ? 1 : 0
  function billow(t, lightDir = 3) {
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
    const dx = Math.round(clamp(lightDir, -3, 3))
    const shadeDX = dx * 4
    for (let y = 4; y < height - 4; y++) {
      for (let x = 5; x < width - 5; x++) {
        const j = (y << 8) + (x & 255)
        const n = noise[j] * mix + noise[j + 7300] * (1 - mix)
        const i = (y + Math.round(n * .64)) * width + x + Math.round(noise[j + 545] * .75)
        if (!z[i]) continue
        const depth = Math.sqrt(z[i])
        // 受光方向随日月从东到西转动：晨光左亮、正午顶亮、暮色右亮。
        const rim = Math.sqrt(z[i + dx - width * 3] || 0)
        const shade = Math.sqrt(z[i + shadeDX - width * 18] || 0)
        const k = y * width + x
        light[k] = 255 * (.48 + (depth - rim) * .092 - Math.max(0, shade - depth) * .016
          + .024 * n + (86 - y) * .002 + noise[j + 891] * .009)
        rgba[k * 4 + 3] = 253 * Math.min(1, (y - 4) / 9, depth * .14, Math.max(0, (161 - y + n) / 51))
      }
    }
  }
  // 天光快速变化时只重着色，沿用上次计算的云形、受光和透明度。
  function tint() {
    const rgba = pixels.data
    const red = shadow >> 16, green = (shadow >> 8) & 255, blue = shadow & 255
    const dr = (bright >> 16) - red, dg = ((bright >> 8) & 255) - green, db = (bright & 255) - blue
    for (let i = 0, k = 0; i < light.length; i++, k += 4) {
      if (!rgba[k + 3]) continue
      const amount = light[i] / 255
      rgba[k] = red + dr * amount
      rgba[k + 1] = green + dg * amount
      rgba[k + 2] = blue + db * amount
    }
    paint.putImageData(pixels, 0, 0)
  }
  return (t, palette, lightDir = 3) => {
    const dark = parseInt(palette[4].slice(1), 16)
    const lit = parseInt(palette[5].slice(1), 16)
    const dir = Math.round(clamp(lightDir, -3, 3))
    const first = frame < 0
    frame = (frame + 1) % 3
    const due = t >= nextUpdate || t < nextUpdate - .125
    const update = first || dir !== lastDir || (due && frame === slot)
    if (update) {
      lastDir = dir
      billow(t, dir)
      // 两岸错开帧位计算光照，倍速播放时也不会退化为同帧双云全像素重算。
      nextUpdate = (Math.floor(t * 8 + offset) + 1 - offset) / 8
    }
    if (update || colorShift(shadow, dark) > 10 || colorShift(bright, lit) > 10) {
      shadow = dark
      bright = lit
      tint()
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
  return (t, mod) => {
    const { solarHour: hour = scene.hour, darkness, cloudCover, windTravel = 0 } = scene
    const twilight = 1 - smooth(Math.abs(hour - (hour < 12 ? 6 : 18)) / 2.8)
    const palette = skyColors(skyPalette(scene, twilight), scene)
    const sky = ctx.createLinearGradient(0, 0, 0, shore)
    sky.addColorStop(0, palette[0])
    sky.addColorStop(.54, palette[1])
    sky.addColorStop(.87, palette[2])
    sky.addColorStop(1, palette[3])
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, shore + 1)
    const position = scene.sun
    const radius = Math.min(w, h) * .04
    const size = position.night ? (mod?.moon ? 1.45 : 1) : 1 + .28 * twilight
    drawStars(ctx, scene, t, mod?.stars, radius * size)
    drawAstronomy(ctx, scene, t)
    if (twilight > 0) {
      // 太阳还在山后时，霞光已经照到同一侧的云底。
      const horizon = .5 + (hour < 12 ? -1 : 1) * (scene.titleScreen ? homeSpan : sunSpan)
      glow(ctx, w * horizon, shore * .79, h * .72, '#ffda82', twilight * (1 - cloudCover) * .8)
    }
    if (scene.quiet && position.visibility > 0) {
      // 微亮的天空从日月一侧渐变到背光一侧。
      glow(ctx, position.x, position.y, Math.min(w, h) * .64,
        position.night ? '#859bfa' : '#ffefb5', position.visibility * position.light * .21)
    }
    orb(ctx, scene, radius * size, twilight)
    const drift = windTravel * 3
    const lightDir = ((position.x / w) - .5) * 7.5
    const left = leftBank(t, stormColors(palette, scene), lightDir)
    const right = rightBank(t, palette, -lightDir)
    const form = scene.natural?.cloudForm ?? { flatness: 1, cirrus: .28, tower: 1 }
    const opacity = .89 - darkness * .38 + .1 * cloudCover
    // 细长的高云（春絮/秋卷）顺风经过，低云随季节与天气改变耸立度。
    ctx.save()
    ctx.scale(1, .22 * (.82 + .22 * form.flatness))
    for (let i = 0; i < 4; i++) {
      const u = ((i * .31 + .25) * w + drift * 14) / (w + 420)
      const x = (u - Math.floor(u)) * (w + 420) - 210
      const y = shore * (.2 + (i * .43) % .51)
      cloud(ctx, i % 2 ? left : right, x, y / (.22 * (.82 + .22 * form.flatness)), 330 + i * 32, i % 2 ? 1 : -1, opacity * form.cirrus)
    }
    ctx.restore()
    if (cloudCover > .1) {
      // 阴天云帘沿真实风程持续漂移聚散，不再原地左右摇摆。
      const span = w + bank * 1.15
      for (let i = 0; i < 4; i++) {
        const u = ((i / 4) + drift * .014) % 1
        const wrapped = u < 0 ? u + 1 : u
        const x = wrapped * span - bank * .57
        const fade = Math.sin(wrapped * Math.PI) ** .6
        ctx.save()
        ctx.translate(x, shore * (.23 + .09 * (i % 2)))
        ctx.scale(1, .76 + .24 * form.flatness)
        cloud(ctx, i % 2 ? right : left, 0, 0, Math.max(bank, .63 * w), i % 2 ? -1 : 1, (cloudCover - .1) * .62 * fade)
        ctx.restore()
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
      ctx.scale(1, .61 * form.flatness)
      cloud(ctx, layer, 64 * Math.sin(phase * 2), 10 * Math.sin(phase * 4), bank * .81, side, bankAlpha * (scene.quiet ? .12 : .74))
      ctx.restore()
      for (let i = 0; i < 2; i++) {
        const u = phase + .5 + i * .5
        const age = u - Math.floor(u)
        const altitude = (side === 1 ? .53 : .58) - .1 * (age - .5) + i * .052
        const strength = Math.min(1, age * 3.6, (1 - age) * 3.6)
        ctx.save()
        ctx.translate(x + w * .13 * side + (age - .5) * bank * .54, shore * altitude)
        ctx.scale(1, form.tower)
        cloud(ctx, layer, 0, 0, bank * (1 - i * .12), side, bankAlpha * strength * (scene.quiet ? .78 : 1))
        ctx.restore()
      }
    }
    drawSkyAir(ctx, scene, t)
    // 云在日月之前。云边只透出暖光，日轮不会盖住云头。
    if (!position.night && position.visibility > 0) {
      glow(ctx, position.x, position.y, radius * 2.9, '#fff2a6', position.visibility * .36)
    }
  }
}
