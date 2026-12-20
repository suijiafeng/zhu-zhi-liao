import { visualRand } from '../utils.js'
import { ease } from '../environment/time.js'

// 星位和亮度固定，云雾、暮光和月色只改变肉眼能看见其中多少颗。
const seed = { visualSeed: 5267 }
const stars = Array.from({ length: 286 }, () => ({
  x: visualRand(seed, 0, 1), y: visualRand(seed, 0, .83),
  threshold: visualRand(seed, 0, .94), phase: visualRand(seed, 0, 6.28),
}))

export function starVisibility({ darkness, cloudCover, fog = 0, sun }, starry) {
  const clear = (1 - ease((cloudCover - .1) / .67)) * (1 - ease(fog))
  const moon = sun.night ? sun.light * sun.visibility : 0
  return ease((darkness - .56) / .44) * clear * (starry ? 1 : .82) * (1 - moon * .68)
}

export function drawStars(ctx, scene, t, starry, radius) {
  const visibility = starVisibility(scene, starry)
  if (visibility <= 0) return
  const { w, shore, sun, hour } = scene
  const dayOfYear = scene.natural?.siderealDay ?? scene.dayOfYear ?? 0
  const span = Math.min(w, shore) * .35
  const night = dayOfYear && hour < 12 ? dayOfYear - 1 : dayOfYear
  const shift = night / 365 + ((hour + 12) % 24) / 48
  // 夏秋晴夜（少月光、低云量）斜挂一缕淡银河，随恒星日缓慢移位。
  const milky = ease((visibility - .32) / .42) *
    ease(1 - Math.abs(dayOfYear - 205) / 85)
  if (milky > .02) {
    ctx.save()
    ctx.translate(w * (.36 + .28 * ((shift * .6) % 1)), shore * .34)
    ctx.rotate(-.44)
    const band = ctx.createRadialGradient(0, 0, shore * .03, 0, 0, shore * .65)
    band.addColorStop(0, '#c8e4ff24')
    band.addColorStop(.48, '#9ec4f212')
    band.addColorStop(1, '#7ea5df00')
    ctx.scale(1.9, .34)
    ctx.globalAlpha = milky
    ctx.fillStyle = band
    ctx.fillRect(-shore * .7, -shore * .7, shore * 1.4, shore * 1.4)
    ctx.restore()
  }
  for (const star of stars) {
    const { threshold, phase } = star
    if (threshold >= visibility) continue
    const x = ((star.x + shift) % 1) * w
    const y = star.y * shore
    const d2 = (x - sun.x) ** 2 + (y - sun.y) ** 2
    if (sun.night && sun.visibility && d2 < radius * radius) continue
    const near = d2 / (span * span)
    const glow = sun.night ? sun.light * sun.visibility * Math.max(0, 1 - near) : 0
    const light = ease((visibility * (1 - glow) - threshold) * 7)
    if (!light) continue
    const r = .65 + (1 - threshold) ** 5 * 1.75
    ctx.globalAlpha = light * (.72 + .23 * Math.cos(phase + t * (1 + phase * .18)))
    ctx.fillStyle = phase > 4 ? '#cbe6ff' : '#fff5d8'
    ctx.beginPath()
    ctx.arc(x, y, r * .55, 0, Math.PI * 2)
    ctx.fill()
    if (threshold < .055) {
      ctx.globalAlpha *= .6
      ctx.fillRect(x - 3.5, y - .5, 7, 1)
      ctx.fillRect(x - .5, y - 3.5, 1, 7)
    }
  }
  ctx.globalAlpha = 1
}

export function moonFace(ctx, { light, waning, tilt }) {
  if (light === 1) {
    ctx.arc(0, 0, 1, 0, Math.PI * 2)
    return
  }
  const bend = 1 - 2 * light
  ctx.save()
  if (waning) ctx.scale(-1, 1)
  ctx.rotate(tilt)
  ctx.arc(0, 0, 1, -Math.PI / 2, Math.PI / 2)
  if (bend) ctx.ellipse(0, 0, Math.abs(bend), 1, 0, Math.PI / 2, -Math.PI / 2, bend > 0)
  ctx.closePath()
  ctx.restore()
}

function moonHalo(ctx, { sun, w, h }, t) {
  const r = Math.min(w, h) * .18
  const halo = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, r)
  halo.addColorStop(0, '#e2f4ff90')
  halo.addColorStop(.56, '#a4d1ff10')
  halo.addColorStop(.68, '#eeb88946')
  halo.addColorStop(.73, '#f1f7eb9c')
  halo.addColorStop(.79, '#abd5ff68')
  halo.addColorStop(1, '#9bcfff00')
  ctx.globalAlpha *= sun.visibility * sun.light * (.84 + .16 * Math.sin(t * .47))
  ctx.fillStyle = halo
  ctx.fillRect(sun.x - r, sun.y - r, 2 * r, 2 * r)
}

// 各条轨迹反向延伸到当季辐射点（随日期缓慢偏移，不再固定从右上角同一像素划出）。
function meteors(ctx, { w, shore, skyEvent, natural, dayOfYear = 0 }, t) {
  const shower = skyEvent === 'meteorShower'
  const cycle = shower ? 8 : 13
  const size = Math.min(shore, w)
  const day = natural?.siderealDay ?? dayOfYear
  const radiantX = .26 + ((day * .137) % .58)
  const baseAngle = radiantX > .5 ? 2.54 : .62
  for (const delay of shower ? [0, .38, .9, 2.1, 2.38, 4.65, 6.1] : [0]) {
    const elapsed = t - delay - .55
    const pass = Math.floor(elapsed / cycle)
    const seed = Math.sin(pass * 73 + delay * 52 + .7)
    const p = (elapsed - pass * cycle) / (.92 + seed * .24)
    if (p >= 1) continue
    const angle = baseAngle + seed * .29
    const travel = size * (.15 + .23 * Math.cos(delay * 11 + pass) ** 2 + p * .44)
    const x = radiantX * w + Math.cos(angle) * travel
    const y = .08 * shore + Math.sin(angle) * travel
    const trail = Math.min(.39, p) * size * .44
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.globalAlpha *= Math.sin(Math.PI * p) ** .7
    const fire = ctx.createLinearGradient(-trail, 0, 0, 0)
    fire.addColorStop(0, '#80c5ff00')
    fire.addColorStop(.74, '#a8daffaa')
    fire.addColorStop(1, '#fff6dc')
    ctx.fillStyle = fire
    ctx.beginPath()
    ctx.moveTo(-trail, 0)
    ctx.lineTo(0, -1.8)
    ctx.lineTo(0, 1.8)
    ctx.fill()
    const flare = ctx.createRadialGradient(0, 0, 0, 0, 0, 12)
    flare.addColorStop(0, '#fffff3')
    flare.addColorStop(.26, '#fff5bbda')
    flare.addColorStop(1, '#82defe00')
    ctx.fillStyle = flare
    ctx.fillRect(-12, -12, 24, 24)
    ctx.restore()
  }
}

const skyEvents = { moonHalo, meteor: meteors, meteorShower: meteors }

export function drawAstronomy(ctx, scene, t) {
  const paint = skyEvents[scene.skyEvent]
  if (!paint || !scene.sun.night) return
  ctx.save()
  ctx.globalAlpha *= scene.detailAlpha ?? 1
  paint(ctx, scene, paint === meteors ? scene.skyAge ?? t : t)
  ctx.restore()
}
