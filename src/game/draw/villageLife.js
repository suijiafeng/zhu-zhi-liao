import { seedFor } from '../environment/random.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { winterCover } from './foliage.js'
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
  // 优先对准挂着“茶”旗的茶铺屋脊，另取对岸一户实墙坡顶远屋升起细柔炊烟。
  const list = scene.houses?.length ? scene.houses : scene.eaves
  const teahouse = list.find(e => e.tea) ?? scene.eaves[0]
  const farHouse = list.findLast(e => !e.tea && e !== teahouse && e.kind !== 'pavilion' && e.kind !== 'garden' && e.kind !== 'gable')
    ?? scene.eaves.findLast(e => !e.tea && e !== teahouse)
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

function paintWindowOverlay(c, win, fillStyle, timber) {
  if (win.round) {
    c.beginPath()
    c.arc(win.x, win.y, win.r, 0, Math.PI * 2)
    c.fillStyle = fillStyle
    c.fill()
    const span = Math.sqrt(Math.max(0, win.r * win.r - 9))
    for (const k of [-3, 3]) {
      line(c, timber, 1.6, win.x + k, win.y - span, win.x + k, win.y + span)
      line(c, timber, 1.6, win.x - span, win.y + k, win.x + span, win.y + k)
    }
    return
  }
  const { x, y, w, h, fullY = y, fullH = h, rail } = win
  const panes = Math.round(w / 8)
  const drawSlice = (sy, sh) => {
    c.fillStyle = fillStyle
    c.fillRect(x, sy, w, sh)
    c.fillStyle = timber
    for (let i = 1; i < panes; i++) c.fillRect(x + w * i / panes - .7, sy, 1.4, sh)
    for (const dy of [5, fullH - 6]) {
      const barY = fullY + dy
      if (barY >= sy && barY + 1.5 <= sy + sh) c.fillRect(x, barY, w, 1.5)
    }
  }
  if (rail) {
    // 避开二楼美人靠横栏与栏顶积雪，仅覆盖栏上和栏柱间的真实窗格。
    drawSlice(y, 10)
    drawSlice(-20, 7)
    c.fillStyle = timber
    for (let rx = -44; rx <= 44; rx += 8) {
      if (rx + 2.5 > x && rx < x + w) {
        const left = Math.max(rx, x)
        const right = Math.min(rx + 2.5, x + w)
        c.fillRect(left, -20, right - left, 7)
      }
    }
  } else {
    drawSlice(y, h)
  }
}

// 随风摆动的茶铺“茶”字幡、晴雨自收的跨年晾衣，以及黄昏陆续点灯→深夜逐户熄灯的作息叠层。
function drawHouseProps(c, scene, t, wind) {
  const houses = scene.houses?.length ? scene.houses : scene.eaves
  if (!houses?.length) return
  const dark = scene.darkness ?? 0
  const pulse = scene.natural?.villagePulse
  const year = scene.yearIndex ?? 0
  const timber = mixColor('#653b2a', '#321d22', dark)
  const unlitGlass = mixColor('#374d52', '#192434', dark)
  const laundryPalette = [
    ['#c85d47', '#ffe6ab'],
    ['#487893', '#f5ebd1'],
    ['#68845a', '#f2cf8d'],
    ['#a3596d', '#e4eff0'],
  ]
  const [clothA, clothB] = laundryPalette[(year + (scene.worldSeed ?? 0)) % laundryPalette.length]
  const laundryOut = pulse ? pulse.laundryOut
    : !(scene.rain || scene.snow || (scene.season === 'winter' && (scene.snowCover ?? 1) > .08))

  for (let i = 0; i < houses.length; i++) {
    const house = houses[i]
    const unit = house.size ?? 1
    const breeze = wind(house.x)

    // 1. 窗灯昼夜作息（先于茶幡与晾衣绘制，避免压住飘动的布料；仅落在真实窗格并保持木格）。
    if (pulse && house.windows?.length) {
      const litWindows = house.windows.filter(w => w.lit !== false)
      if (litWindows.length) {
        const keepLate = house.tea || (house.side === 1 && (house.index ?? i) <= 2)
        const lamp = pulse.houseLamp((house.index ?? i) + (house.side === -1 ? 8 : 0), keepLate)
        const warmAlpha = lamp > dark + .02 ? (lamp - dark) * .82 : 0
        const dimAlpha = dark > .04 && lamp < dark - .02
          ? Math.min(1, (dark - lamp) / Math.max(dark, .08)) * ease(dark / .12) : 0
        if (warmAlpha > .01 || dimAlpha > .01) {
          c.save()
          c.translate(house.x, house.y)
          c.scale((house.side ?? 1) * unit, unit)
          if (house.kind === 'inn') {
            c.beginPath()
            c.rect(-50, -50, 100, 120)
            for (const lx of [-40, 40]) {
              c.moveTo(lx + 6, 16)
              c.ellipse(lx, 16, 6, 8.8, 0, 0, Math.PI * 2)
            }
            c.clip('evenodd')
          }
          c.globalAlpha *= warmAlpha > 0 ? warmAlpha : dimAlpha
          const color = warmAlpha > 0 ? '#ffce6b' : unlitGlass
          for (const win of litWindows) paintWindowOverlay(c, win, color, timber)
          c.restore()
        }
      }
    }

    // 2. 茶铺“茶”字幡：随风轻摆
    if (house.tea) {
      const sway = breeze * 3.8 + Math.sin(t * 2.4) * 1.4
      c.save()
      c.translate(house.x, house.y)
      c.scale(unit, unit)
      c.beginPath()
      c.moveTo(26, 10)
      c.lineTo(45, 10)
      c.quadraticCurveTo(45 + sway * .5, 27, 45 + sway, 44)
      c.lineTo(26 + sway, 44)
      c.quadraticCurveTo(26 + sway * .5, 27, 26, 10)
      c.closePath()
      fill(c, mixColor('#a42c1c', '#b74320', dark))
      c.fillStyle = '#ffedac'
      c.font = 'bold 16px "Kaiti SC", serif'
      c.textAlign = 'center'
      c.fillText('茶', 35.5 + sway * .45, 32)
      line(c, '#efb953', 2, 26 + sway * .88, 40, 45 + sway * .88, 40)
      c.restore()
    }

    // 3. 偏门民居晾衣（覆盖桥头较小的左岸民居）：雨雪大风与雪冬自动收起，晴暖随风微摆、跨年换色
    if (house.laundry && laundryOut) {
      const flap = breeze * 2.6 + Math.sin(t * 2.8 + i) * 1.2
      c.save()
      c.translate(house.x, house.y)
      c.scale(unit, unit)
      c.beginPath()
      c.moveTo(-13, 9)
      c.lineTo(-1, 9)
      c.lineTo(-1 + flap, 28)
      c.lineTo(-13 + flap, 28)
      c.closePath()
      fill(c, mixColor(clothA, '#4c3846', dark * .72))
      c.beginPath()
      c.moveTo(-25, 9)
      c.lineTo(-16, 9)
      c.lineTo(-16 + flap * .8, 22)
      c.lineTo(-25 + flap * .8, 22)
      c.closePath()
      fill(c, mixColor(clothB, '#7c8c96', dark * .72))
      c.restore()
    }
  }
}

// 整条河道的连续水位湿线（春涨夏汛淹高石岸，冬枯晴燥露出浅色干石边，避开石桥桥洞开口）与闪电照亮岸墙反光。
function drawShoreWaterline(c, scene) {
  const { w, shore, darkness = 0, natural } = scene
  if (!natural) return
  const scale = villageScale(scene)
  const width = w / scale
  const size = Math.min(1.28, width / 1360)
  const archCenter = w * .6
  const archHalf = 39 * size * scale
  const leftEnd = Math.max(0, archCenter - archHalf)
  const rightStart = Math.min(w, archCenter + archHalf)
  const level = natural.waterLevel ?? 0
  c.save()
  if (level > .04) {
    // 涨水时深色湿线沿两岸石墙与桥脚向上洇湿，不穿过桥洞净空。
    const wetH = (2 + 6.5 * level) * scale
    c.globalAlpha = Math.min(.52, level * .55)
    c.fillStyle = mixColor('#1e3a3e', '#081829', darkness)
    if (leftEnd > 0) c.fillRect(0, shore - wetH, leftEnd, wetH + 1)
    if (rightStart < w) c.fillRect(rightStart, shore - wetH, w - rightStart, wetH + 1)
  } else if (level < -.08) {
    // 枯水退潮时石墙底部露出一道浅灰干石边线，同样避开桥洞。
    const dryH = (1.5 + 3.5 * -level) * scale
    c.globalAlpha = Math.min(.42, -level * .48)
    c.fillStyle = mixColor('#dfd5bc', '#5c6e80', darkness)
    if (leftEnd > 0) c.fillRect(0, shore - dryH, leftEnd, dryH)
    if (rightStart < w) c.fillRect(rightStart, shore - dryH, w - rightStart, dryH)
  }
  // 强闪电一刹那照亮对岸白墙与石桥。
  if (natural.lightning?.glare > .02) {
    const bx = w * natural.lightning.xFrac
    const flash = c.createRadialGradient(bx, shore - 45 * scale, 10, bx, shore - 45 * scale, w * .45)
    flash.addColorStop(0, '#eef5ff')
    flash.addColorStop(.55, '#c4dcff44')
    flash.addColorStop(1, '#98b8f000')
    c.globalAlpha = natural.lightning.glare * .65
    c.fillStyle = flash
    c.fillRect(0, Math.max(0, shore - 220 * scale), w, 220 * scale)
  }
  c.restore()
}

// 雨中与雨后湿瓦沿每户真实屋脊透出微光；冬雪放晴后向阳屋坡先融出青瓦色（兼容快览未显式传 snowCover 的雪冬）。
function drawRoofSheen(c, scene) {
  if (!scene.eaves?.length) return
  const dark = scene.darkness ?? 0
  const wet = Math.max(scene.rain ?? 0, scene.afterRain ? .65 : 0, scene.waterside === 'eaveDrips' ? .55 : 0)
  const cover = scene.snowCover ?? winterCover(scene)
  const thaw = scene.season === 'winter'
    ? ease((.08 - (scene.snow ?? 0)) / .06) *
      ease(((scene.sun?.visibility ?? 0) - .2) / .3) *
      ease((cover - .12) / .2) * .58
    : 0
  if (wet <= .05 && thaw <= .02) return
  // 按太阳横向位置连续分配左右屋坡的融雪权重：上午偏左、正午双坡同融、下午偏右，跨正午不翻面。
  const sunFrac = (scene.sun?.x ?? scene.w * .5) / Math.max(1, scene.w)
  const slopeThaws = [
    [-1, ease((.78 - sunFrac) / .48)],
    [1, ease((sunFrac - .22) / .48)],
  ]
  for (const eave of scene.eaves) {
    const unit = eave.size ?? 1
    const ridge = eave.ridge ?? 32
    const h = eave.roofHeight ?? 24
    const roofY = eave.roofY ?? 0
    c.save()
    c.translate(eave.x, eave.y)
    c.scale(unit, unit)
    c.translate(0, roofY)
    if (wet > .05) {
      c.globalAlpha = wet * (dark > .5 ? .2 : .3)
      c.beginPath()
      c.moveTo(-52, -9)
      c.quadraticCurveTo(-43, -6, -ridge, -h + 2)
      c.lineTo(ridge, -h + 2)
      c.quadraticCurveTo(43, -6, 52, -9)
      stroke(c, mixColor('#e8f6ff', '#9ec5ea', dark), 2.2)
    }
    if (thaw > .02) {
      const slate = mixColor('#4a6675', '#1d3247', dark)
      for (const [side, weight] of slopeThaws) {
        if (weight <= .01) continue
        c.globalAlpha = thaw * .68 * weight
        c.beginPath()
        c.moveTo(0, -h + 1)
        c.lineTo(side * ridge, -h + 1)
        c.quadraticCurveTo(side * 45, -7, side * 54, -10)
        c.quadraticCurveTo(side * 34, -3, 0, -5)
        c.closePath()
        fill(c, slate)
      }
    }
    c.restore()
  }
}

export function drawVillageLife(ctx, scene, t, wind) {
  if (!scene.titleScreen) return
  const scale = villageScale(scene)
  const width = scene.w / scale
  const center = width * .6
  const size = Math.min(1.28, width / 1360)

  drawHouseProps(ctx, scene, t, wind)
  drawRoofSheen(ctx, scene)
  drawShoreWaterline(ctx, scene)
  drawTeahouseSmoke(ctx, scene, t, wind)

  ctx.save()
  ctx.translate(0, scene.shore)
  ctx.scale(scale, scale)
  ctx.translate(center, 0)
  ctx.scale(size, size)
  drawBridgeTraveler(ctx, scene, t, wind(scene.w * .6))
  ctx.restore()
}
