import { seedFor } from '../environment/random.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { fill, line, oval, stroke } from './ink.js'
import { villageScale } from './village.js'

const bridgeHalf = 137
const crest = x => -11 - 36 * (1 + Math.cos(x * Math.PI / bridgeHalf)) / 2
const lockedTravelers = new Map()

// 按当前时刻决定石桥上是否有过客。出场瞬间锁定装束，避免走到桥中因起雨或入夜突然变形。
export function bridgeTraveler(scene) {
  if (!scene.titleScreen || scene.worldSeed == null || scene.worldDay == null) return null
  const shelterFade = 1 - ease((scene.shelter ?? 0) / .35)
  if (shelterFade <= .01) return null
  // 每半天或快览每段时段至多安排一位过客，在桥面停留约 14 秒。
  const quick = scene.dayIndex == null
  const cycle = quick ? 26 : 18
  const clock = quick ? (scene.weatherTick ?? 0) / 60 : (scene.worldDay ?? 0) * 24
  const slot = Math.floor(clock / cycle)
  const local = (clock - slot * cycle) / cycle
  const roll = seedFor(scene.worldSeed ^ 0x627269, slot)
  // 约 55% 的窗口有过客，留足空桥的呼吸感。
  if (roll % 9 >= 5) return null
  const span = .62
  const start = .1 + ((roll >>> 4) % 100) / 100 * (.8 - span)
  const progress = (local - start) / span
  if (progress <= 0 || progress >= 1) return null

  const key = `${scene.worldSeed}/${quick ? 'q' : 'd'}/${slot}`
  let kind = lockedTravelers.get(key)
  if (!kind) {
    const wet = (scene.rain ?? 0) > .18 || (scene.snow ?? 0) > .18
    const dark = (scene.darkness ?? 0) > .48
    if (wet) kind = 'umbrella'
    else if (dark) kind = 'lantern'
    else {
      const pick = (roll >>> 14) % 3
      kind = pick === 0 ? 'pair' : pick === 1 ? 'porter' : 'stroller'
    }
    if (lockedTravelers.size >= 16) lockedTravelers.delete(lockedTravelers.keys().next().value)
    lockedTravelers.set(key, kind)
  }
  const dir = (roll >>> 12) & 1 ? 1 : -1
  return { progress, dir, kind, roll, shelterFade }
}

export function teahouseSmokeStrength(scene) {
  if (!scene.titleScreen || scene.shelter >= 1) return 0
  const hour = scene.solarHour ?? scene.hour ?? 12
  const morning = ease((hour - 5.2) / 1.4) * ease((9.6 - hour) / 1.6)
  const supper = ease((hour - 16.4) / 1.2) * ease((20.4 - hour) / 1.5)
  const winter = scene.season === 'winter' ? .62 : 0
  return Math.max(morning * .85, supper * .9, winter) * (1 - .55 * (scene.rain ?? 0))
}

function drawPerson(c, x, y, dir, step, height, coat, ink, hat) {
  const stride = Math.sin(step) * 2.4
  const bob = Math.abs(Math.cos(step)) * .7
  c.save()
  c.translate(x, y - bob)
  // 脚步与衣摆
  line(c, ink, 2.2, 0, -height * .38, -stride, 0)
  line(c, ink, 2.2, 0, -height * .38, stride, 0)
  c.beginPath()
  c.moveTo(-2.4, -height * .3)
  c.lineTo(2.4, -height * .3)
  c.lineTo(1.7 * dir, -height * .76)
  c.lineTo(-1.7 * dir, -height * .76)
  c.closePath()
  fill(c, coat, ink, .7)
  oval(c, .4 * dir, -height * .88, 2.1, 2.2, '#f2c191', 0, ink)
  if (hat) {
    c.beginPath()
    c.moveTo(-4.8, -height * .95)
    c.quadraticCurveTo(0, -height * 1.15, 4.8, -height * .95)
    c.closePath()
    fill(c, hat, ink, .65)
  } else {
    oval(c, 0, -height * .93, 2.2, 1.5, ink)
  }
  c.restore()
}

function drawBridgeTraveler(c, scene, t, breeze) {
  const guest = bridgeTraveler(scene)
  if (!guest) return
  const { progress, dir, kind, roll, shelterFade } = guest
  const alpha = ease(progress / .08) * ease((1 - progress) / .08) * shelterFade
  const x = dir > 0 ? -bridgeHalf + 2 * bridgeHalf * progress : bridgeHalf - 2 * bridgeHalf * progress
  const y = crest(x) - 5.5
  const dark = scene.darkness ?? 0
  const ink = mixColor('#262838', '#0a1426', dark)
  const coats = ['#395e74', '#6d4b3c', '#4b6852', '#7a3f3a']
  const coat = mixColor(coats[roll % coats.length], '#1c2b40', dark * .7)
  const step = progress * 58

  c.save()
  c.globalAlpha *= alpha * (1 - .25 * (scene.fog ?? 0))
  drawPerson(c, x, y, dir, step, 14.5, coat, ink, kind === 'porter' ? '#b89259' : null)

  if (kind === 'pair') {
    const childX = x - dir * 7.5
    const childY = crest(childX) - 5.5
    drawPerson(c, childX, childY, dir, step * 1.35 + 1, 10.2, mixColor('#bf4f36', '#4d2834', dark * .65), ink, null)
    line(c, ink, 1.1, x - dir * 1.5, y - 8, childX + dir * 1.2, childY - 6)
  } else if (kind === 'porter') {
    const sway = Math.sin(step) * .8
    const py = y - 10.2
    line(c, mixColor('#80532c', '#3b2b28', dark), 1.5, x - 11, py - sway, x + 11, py + sway)
    for (const side of [-1, 1]) {
      const bx = x + side * 10
      const by = py + side * sway + 4.5
      line(c, ink, .8, bx, py + side * sway, bx, by)
      oval(c, bx, by + 1, 3.2, 2.2, mixColor('#b98c4f', '#4f4338', dark), 0, ink)
    }
  } else if (kind === 'umbrella') {
    const tilt = breeze * .09 + dir * .08
    c.save()
    c.translate(x + dir * 1.5, y - 15.5)
    c.rotate(tilt)
    line(c, ink, 1.1, 0, 0, 0, 7.5)
    c.beginPath()
    c.moveTo(-10, .8)
    c.quadraticCurveTo(0, -6.5, 10, .8)
    c.closePath()
    fill(c, mixColor('#c44e39', '#6e3136', dark * .75), ink, .8)
    stroke(c, mixColor('#ffe3aa', '#b48a62', dark), .7)
    c.restore()
  } else if (kind === 'lantern') {
    const lx = x + dir * 6.5
    const ly = y - 7 + Math.sin(t * 4.5) * .6
    line(c, ink, .9, x + dir * 1.8, y - 9.5, lx, ly - 2)
    const halo = c.createRadialGradient(lx, ly, 1, lx, ly, 15)
    halo.addColorStop(0, '#ffcb66cc')
    halo.addColorStop(.45, '#ff9d3b55')
    halo.addColorStop(1, '#ff8a2400')
    c.fillStyle = halo
    c.fillRect(lx - 15, ly - 15, 30, 30)
    oval(c, lx, ly, 2.2, 2.8, '#ffe28a', 0, '#c65c28')
  }
  c.restore()
}

function drawTeahouseSmoke(c, scene, t, wind) {
  const strength = teahouseSmokeStrength(scene)
  if (strength <= .02 || !scene.eaves?.length) return
  const dark = scene.darkness ?? 0
  const smokeColor = mixColor('#f5f7f8', '#8aa5be', dark * .75)
  // 优先对准挂着“茶”旗的茶铺屋脊，另取对岸一户远屋升起细柔炊烟。
  const teahouse = scene.eaves.find(e => e.tea) ?? scene.eaves[0]
  const farHouse = scene.eaves.findLast(e => !e.tea && e !== teahouse)
  const spots = farHouse ? [teahouse, farHouse] : [teahouse]
  c.save()
  for (let s = 0; s < spots.length; s++) {
    const eave = spots[s]
    if (!eave) continue
    const unit = eave.size ?? 1
    const baseX = eave.x + (eave.tea ? 8 : -10) * unit
    const baseY = eave.y - (eave.tea ? 38 : 30) * unit
    const drift = wind(baseX)
    for (let i = 0; i < 6; i++) {
      const p = (t * .14 + i / 6 + s * .37) % 1
      const rise = p * 54 * unit
      const sway = drift * p * 34 * unit + Math.sin(t * 1.4 + i * 1.9 + s) * 5 * p * unit
      const r = (2.6 + 8.5 * p) * unit
      c.globalAlpha = strength * .26 * Math.sin(p * Math.PI) * (1 - .35 * (scene.fog ?? 0))
      oval(c, baseX + sway, baseY - rise, r, r * .62, smokeColor)
    }
  }
  c.restore()
}

export function drawVillageLife(ctx, scene, t, wind) {
  if (!scene.titleScreen) return
  const scale = villageScale(scene)
  const width = scene.w / scale
  const center = width * .6
  const size = Math.min(1.28, width / 1360)

  drawTeahouseSmoke(ctx, scene, t, wind)

  ctx.save()
  ctx.translate(0, scene.shore)
  ctx.scale(scale, scale)
  ctx.translate(center, 0)
  ctx.scale(size, size)
  drawBridgeTraveler(ctx, scene, t, wind(scene.w * .6))
  ctx.restore()
}
