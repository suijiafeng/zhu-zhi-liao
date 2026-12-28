import { visualRand } from '../utils.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'

// 固定各层的粒子位置和速度，天气变化只调强弱，不影响计分和事件抽取。
const seed = { visualSeed: 9127 }
const rand = (a, b) => visualRand(seed, a, b)
const drops = Array.from({ length: 270 }, () => ({
  x: rand(0, 1), y: rand(0, 1), speed: rand(.78, 1.26), phase: rand(0, Math.PI * 2),
}))
const tau = Math.PI * 2
const wrap = (x, width) => x - Math.floor(x / width) * width

// 远雾贴着对岸，近雾只掠过水面，屋檐和柳梢仍能辨认。
export function drawHaze(ctx, scene, t) {
  const { w, shore, darkness, fog, cloudCover, windTravel } = scene
  const mist = fog * .55 + cloudCover * .18
  if (mist < .02) return
  ctx.save()
  const color = mixColor('#ecf2ea', '#849bb9', darkness)
  const band = ctx.createLinearGradient(0, shore * .42, 0, shore + 50)
  band.addColorStop(0, color + '00')
  band.addColorStop(.88, color)
  band.addColorStop(1, color + '44')
  ctx.fillStyle = band
  ctx.globalAlpha = mist
  ctx.fillRect(0, shore * .42, w, shore * .58 + 50)
  if (fog > .01) {
    const cloud = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    cloud.addColorStop(0, color)
    cloud.addColorStop(1, color + '00')
    ctx.fillStyle = cloud
    for (let i = 0; i < 10; i++) {
      const { y, phase, speed } = drops[i]
      ctx.save()
      ctx.translate((wrap(i / 10 + windTravel * .08 * speed, 1) * 1.8 - .4) * w,
        shore - 155 * y + Math.sin(phase + t * .4) * 14)
      ctx.scale(w * .38, 52 + 36 * y)
      ctx.globalAlpha = .63 * fog
      ctx.fillRect(-1, -1, 2, 2)
      ctx.restore()
    }
  }
  ctx.restore()
}

function rain(ctx, { w, h, rain, darkness, windSpeed, windTravel }, t, wind) {
  const n = Math.min(drops.length, Math.ceil(w * h / 7200))
  // 同一景深的水线一次描边，倾角随局部风场变化，呈现出阵风自左向右扫过的传导感。
  ctx.strokeStyle = mixColor('#ecffff', '#b4d7ff', darkness)
  ctx.lineCap = 'round'
  for (let layer = 0; layer < 3; layer++) {
    ctx.globalAlpha = (.32 + layer * .17) * rain
    ctx.lineWidth = 1.2 + layer * .6
    ctx.beginPath()
    for (let i = layer; i < n; i += 3) {
      const p = drops[i]
      const speed = (980 + 350 * layer) * p.speed
      const y = (p.y * h + t * speed) % (h + 80) - 40
      const x = wrap(p.x * w + windTravel * speed * .32, w + 32) - 16
      const slant = (wind ? wind(x) : windSpeed) * .32
      const length = (14 + layer * 9) * p.speed
      ctx.moveTo(x, y)
      ctx.lineTo(x + slant * length, y + length)
    }
    ctx.stroke()
  }
}

function snow(ctx, { w, h, snow, darkness, windTravel }, t) {
  ctx.fillStyle = mixColor('#ffffff', '#e9f6ff', darkness)
  const n = Math.min(drops.length, Math.ceil(w * h / 6100))
  for (let i = 0; i < n; i++) {
    const p = drops[i]
    const size = 1 + i % 4
    const y = (p.y * h + t * (45 + size * 23) * p.speed) % (h + 20) - 10
    const x = wrap(p.x * w + windTravel * (112 + size * 14) + 20 * Math.sin(t * p.speed + p.phase), w + 12) - 6
    ctx.globalAlpha = snow * (.4 + .13 * size) * (.89 + .11 * Math.cos(p.phase + t * 2))
    ctx.beginPath()
    ctx.arc(x, y, size * p.speed, 0, tau)
    ctx.fill()
  }
}

// 飞雪与普通雪花分别运动，风暴增强时淡入近景，避免换天气时整片雪瞬移。
function blowingSnow(ctx, { w, h, blizzard, windSpeed, windTravel }, t) {
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#effaff'
  const count = Math.min(drops.length, Math.ceil(w * h / 4600))
  for (let layer = 0; layer < 3; layer++) {
    const speed = 480 + 190 * layer
    ctx.globalAlpha = blizzard * (.27 + .17 * layer)
    ctx.lineWidth = 1.8 + layer * 1.2
    ctx.beginPath()
    for (let i = layer; i < count; i += 3) {
      const p = drops[i]
      const gust = Math.sin(t * 2.1 + 3 * p.y)
      const x = wrap(p.x * w + windTravel * speed * p.speed + 54 * gust, w + 88) - 44
      const y = (p.y * h + t * 201 * p.speed + 28 * Math.sin(t * 3.3 + p.phase) + 40) % (h + 48) - 24
      ctx.moveTo(x, y)
      ctx.lineTo(x + windSpeed * (9 + 4 * layer + 4 * gust) * p.speed, y + 5 + 3 * Math.cos(t * 3.3 + p.phase))
    }
    ctx.stroke()
  }
}

function hailstones(ctx, { w, h, shore, dock, darkness, hail, windSpeed, quiet }, t) {
  const { water: depth, base, width: deck, deckScale: scale, pondScale: pond } = dock
  const ice = mixColor('#a0d9fa', '#70b6ee', darkness)
  const slant = windSpeed * .21
  const margin = Math.min(.25 * w, .18 * h)
  const n = Math.min(155, Math.ceil(w * h / 14500))
  ctx.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const p = drops[i]
    const cycle = t * p.speed * .8 + p.phase / tau
    const turn = Math.floor(cycle)
    // 每次落点各异，但同一颗的飞行、碰撞和水花共用一个落点。
    let x = ((p.x + turn * .618) % 1) * (w + 2 * margin) - margin
    const z = (p.y + turn * .414) % 1
    const board = !quiet && x < deck
    const water = !quiet && x > w - 550 * pond ? depth - 160 * pond : depth
    const radius = (1.9 + z * 2.8) * p.speed
    let y = board
      ? base + (7 + 56 * z * (1 - x / deck)) * scale - radius
      : shore + water * (.12 + .79 * z)
    const impact = (cycle - turn - .72) / .28
    ctx.globalAlpha = hail * (.48 + .42 * z)
    if (impact < 0) {
      const travel = (cycle - turn) / .72
      const height = (y + 24) * (1 - travel) * (1 + .25 * travel)
      x -= slant * height
      if (x < -10 || x > w + 10) continue
      y -= height
      ctx.strokeStyle = '#ddf6ff88'
      ctx.lineWidth = radius * .85
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x - slant * radius * 4, y - radius * 4)
      ctx.stroke()
    } else if (board) {
      // 飞行时受风偏移，碰到木板后只保留一小段横向速度。
      x += windSpeed * 50 * impact
      y -= 4 * (22 + 22 * z) * impact * (1 - impact)
      ctx.globalAlpha *= 1 - impact ** 3
    } else {
      ctx.globalAlpha *= 1 - impact
      ctx.strokeStyle = ctx.fillStyle = '#d2f4ff'
      ctx.lineWidth = .9 + z
      const ring = radius * (1 + 7 * impact)
      ctx.beginPath()
      ctx.ellipse(x, y, ring, ring * .16, 0, 0, tau)
      ctx.stroke()
      if (impact < .55) {
        const u = impact / .55
        const lift = 16 * radius * u * (1 - u)
        ctx.fillRect(x - ring, y - lift, radius * .6, radius)
        ctx.fillRect(x + ring, y - lift * .7, radius * .5, radius * .8)
      }
      continue
    }
    ctx.fillStyle = ice
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, tau)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(x - radius * .23, y - radius * .26, radius * .58, 0, tau)
    ctx.fill()
  }
}

function fireflies(ctx, scene, t) {
  const { w, shore, darkness, rain, hail, windStrength, season, seasonMix, motion } = scene
  const summer = season === 'summer' ? 1 - seasonMix : season === 'spring' ? seasonMix : 0
  const dated = scene.titleScreen && scene.plantSeed != null
  const wet = Math.max(rain, hail)
  const glow = summer * darkness * (1 - (dated ? ease(wet * 2) : wet)) * (1 - windStrength ** 2)
  if (glow < .01) return
  const gather = motion?.tipX == null ? 0 : motion.steady * (1 - motion.scare)
  for (let i = 0; i < 26; i++) {
    const p = drops[dated ? (i + scene.plantSeed) % drops.length : i]
    const age = season === 'summer' ? scene.seasonProgress : 0
    const active = dated ? ease((age - .22 * p.y) / .13) * ease((1 - age - .17 * p.x) / .16) : 1
    if (!active) continue
    let x = p.x * w + 32 * Math.sin(t * p.speed + p.phase)
    let y = shore - active * p.y * 145 + 14 * Math.cos(t * p.speed * 1.4 + p.phase)
    if (gather && i < 8) {
      const angle = t * p.speed + i * 2.4
      const radius = 43 + p.y * 70
      const follow = gather ** (1 + p.x)
      x += (motion.tipX + radius * Math.cos(angle) - x) * follow
      y += (motion.tipY + radius * Math.sin(angle) - y) * follow
    }
    const pulse = glow * active * (.5 + .5 * Math.sin(t * 2.3 * p.speed + p.phase))
    ctx.fillStyle = '#ffef8c'
    for (const r of [10, 5, 2]) {
      ctx.globalAlpha = pulse * (2 / r) ** 1.5
      ctx.beginPath()
      ctx.arc(x, y, r, 0, tau)
      ctx.fill()
    }
  }
}

export function drawWeather(ctx, scene, t, wind) {
  ctx.save()
  // 厚云压暗岸上的白墙和树梢，保留灯笼的暖色与雪地反光。
  const shade = Math.max(0, scene.cloudCover - .55) * (1 - scene.darkness) * (1 - scene.snow)
  if (shade > 0) {
    ctx.fillStyle = '#203751'
    ctx.globalAlpha = shade * (.37 + .26 * Math.max(scene.rain, scene.hail))
    ctx.fillRect(0, 0, scene.w, scene.h)
  }
  fireflies(ctx, scene, t)
  if (scene.rain > .01) rain(ctx, scene, t, wind)
  if (scene.snow > .01) snow(ctx, scene, t)
  if (scene.blizzard > .01) blowingSnow(ctx, scene, t)
  if (scene.hail > .01) hailstones(ctx, scene, t)
  ctx.restore()
}
