import { ease } from '../../environment/time.js'
import { fishingSpot } from '../../environment/fishing.js'
import { egretVisit } from '../../environment/riverLife.js'
import { egretLesson } from '../../environment/pondVisits.js'
import { drawLotusLesson } from './lotusLesson.js'
import { featherPickup } from './stormDucks.js'
import { drawShallowWater, minnow, shallowStalk } from './shallowEgret.js'
import { oval, lerp, eye, line, fill, stroke, splash } from '../ink.js'
import { winterCover } from '../foliage.js'
import { airFade, depthScale, waterDepth } from '../perspective.js'
import { villageScale } from '../village.js'
import { leftEave, swallowHome } from '../swallowNest.js'

// 近翼幅度稍大，翼尖的反向动作滞后于腕部。
function wings(c, phase, size, color, rim, heading = 1) {
  for (const side of [-1, 1]) {
    c.save()
    const reach = heading * (side < 0 ? .68 : 1) + (1 - heading * heading) * side
    c.scale(size * reach, size)
    const wrist = -22 * Math.sin(phase + side * .11)
    const tip = wrist - 18 * Math.sin(phase - .61)
    c.beginPath()
    c.moveTo(-6, 1)
    c.quadraticCurveTo(0, wrist, 7, wrist)
    c.lineTo(21, tip)
    c.quadraticCurveTo(18, wrist, 11, wrist * .64)
    c.lineTo(6, 2)
    fill(c, color, rim, .9)
    c.restore()
  }
}

export function geese(c, s, t) {
  // 雁阵前后间距和翼展一起缩放，最后一只飞出视野才开始下一程。
  const visit = s.titleScreen && s.lifeProgress != null
  const stride = visit ? s.lifeProgress : (t / 20 + .43) % 1
  const unit = depthScale(s, .26)
  const x = s.w + 32 * unit - (s.w + 280 * unit) * stride
  // 快览里先升到题字上方再换位，等队尾飞过题字才下降。逐日观景沿用原高度。
  const overTitle = visit && s.quiet ? ease(stride / .26) * ease((1 - stride) / .26) : 0
  const level = overTitle ? lerp(s.shore * .31, s.h * .075, overTitle) : s.shore * .31
  // 逆风时翼侧的第二只雁从外侧绕到前面，领头雁退到它原来的位置。雁阵规模随年份在 5～9 只间微变。
  const side = s.yearIndex % 2 ? -1 : 1
  const swap = visit && s.changeLead ? ease((stride - .28) / .4) : 0
  const halfFlock = visit && s.yearIndex ? 2 + (((s.yearIndex ?? 0) + ((s.worldSeed ?? 0) % 3)) % 3) : 3
  for (let i = -halfFlock; i <= halfFlock; i++) {
    const changing = i === 0 || i === side
    const place = changing ? lerp(i, side - i, swap) : i
    const arc = changing ? Math.sin(swap * Math.PI) * (i ? -1 : 1) : 0
    const phase = t * 6.3 - Math.abs(place) * .93 + i * .31
    const depth = .26 + .014 * place
    const k = depthScale(s, depth)
    c.save()
    c.globalAlpha *= airFade(s, depth)
    c.translate(x + (Math.abs(place) * 70 + arc * 43) * unit,
      level + (place * 38 - side * arc * 15) * unit + Math.sin(t * .7 + i * .26) * (12 - 6 * overTitle))
    c.scale(k, k)
    c.rotate(-.12)
    line(c, '#363743', 4, -2, 0, -10, -2, -21, -2)
    line(c, '#af491f', 2.8, -26, -2, -21, -2)
    oval(c, -21, -3, 3.6, 3.2, '#383441')
    oval(c, 1, 0, 14, 4.7, '#4a4246')
    line(c, '#c0b8a8', 2.2, 6, 3, 16, 1)
    const beat = .5 + .5 * Math.cos(.95 * t + i * .14)
    wings(c, .4 + 1.36 * Math.sin(phase) * beat, 1, '#394053')
    c.restore()
  }
}

export function bat(c, s, t, state) {
  const rise = 95 * Math.min(1, state.alarm * 5) * Math.exp(-state.alarm)
  for (let i = 0; i < 3; i++) {
    const p = Math.min(.72, 690 / s.w) * t + 2.2 * i
    const inFlight = s.titleScreen && s.lifeProgress != null
      ? ease((s.lifeProgress - .035 * i) / .23) * ease((1 - s.lifeProgress - .035 * (2 - i)) / .23) : 1
    const depth = (.38 + .14 * Math.cos(p) + .05 * i) * inFlight
    const k = depthScale(s, depth)
    const beat = Math.cos(32 * t + i * 2)
    const level = s.shore * (.35 + .12 * i) + 55 * Math.sin(p * 3.1) + 16 * Math.sin(p * 9)
    c.save()
    c.globalAlpha *= airFade(s, depth)
    c.translate(s.w * lerp(.67 + .06 * i, .5 + .42 * Math.sin(p), inFlight),
      lerp(s.shore - 58, level - rise, inFlight))
    c.rotate(.34 * Math.sin(p * 5.3))
    c.scale(k, k)
    const ink = '#152034'
    oval(c, 0, 0, 3, 6, ink)
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side * (.87 + beat * .16), 1)
      line(c, ink, 2, 0, -2, 4, -8)
      c.beginPath()
      c.moveTo(2, -3)
      c.lineTo(9, -9 + beat * 5)
      c.lineTo(22, -7 + beat * 13)
      c.quadraticCurveTo(14, -5 + beat * 8, 15, 4 + beat * 7)
      c.quadraticCurveTo(9, 0, 9, 6 + beat * 4)
      c.quadraticCurveTo(6, 3, 0, 7)
      fill(c, ink)
      c.restore()
    }
    c.restore()
  }
}

function swift(c, t, carrying, fold, feather, heading) {
  // 喙尖留在原点，回转时尾叉向后收，双翼向两侧展开，胸和喉斑仍有宽度。
  const front = 1 - heading * heading
  c.translate(16 * heading, -1)
  c.beginPath()
  c.moveTo(-16 * heading, 1)
  c.quadraticCurveTo(-8 * heading - 9 * front, -8, heading - 4 * front, -3)
  c.lineTo(23 * heading - 7 * front, -8 - 4 * front)
  c.lineTo(9 * heading, -5 * front)
  c.lineTo(25 * heading + 7 * front, 7 - 19 * front)
  c.quadraticCurveTo(-heading + 9 * front, 5, -16 * heading, 1)
  fill(c, '#1d3448')
  wings(c, t * 14, .77 - fold * .64, '#243b51', undefined, heading)
  if (front) oval(c, -7 * heading, -2, 5 * front, 4 * front, '#1d3448')
  oval(c, -4 * heading, 3, 8 - 3 * front, 2.3, '#e6ddd0')
  oval(c, -11 * heading, 1, 3, 2, '#db5727')
  if (carrying && feather) {
    const x = -23 * heading
    oval(c, x, 1 - 1.7 * heading, 6.1, 2.5, '#fff2ce', .42, '#a37c57')
    line(c, '#e9bd78', 1, -16 * heading, 1, x - 4, -1 - 1.7 * heading)
  } else if (carrying) oval(c, -17, 3, 3.6, 2.4, '#96553a', -.2, '#592d20')
}

export function swallow(c, s, t, state) {
  const eave = swallowHome(s)
  if (!eave) return
  const mudX = Math.max(.35 * s.w, eave.x + s.w * .075)
  const mudY = s.shore + .028 * s.dock.water
  const mudDepth = waterDepth(s, mudY)
  const rush = Math.sin(Math.PI * Math.min(state.alarm / 3, 1))
  const visit = s.titleScreen && s.lifeProgress != null && s.worldDay != null
  const single = visit && s.nest?.single
  for (let i = 0; i < (single ? 1 : 2); i++) {
    // 第一只衔泥，另一只从巢口出发去捡绒羽。两趟都在本次停留内飞回屋檐。
    const feather = visit && i === 1
    const age = visit ? s.lifeProgress * (single ? 7.5 : 10.6) - 3.1 * i : (t + 2.1 + 4.7 * i) % 11
    if (age < 0 || age > 7.5) continue
    const dive = ease(age / 3.4)
    const rise = ease((age - 3.4) / 3.2)
    const atWater = state.alarm - (age - 3.4)
    // 用水面交出的同一进度判断，避免 6.5 - 3.1 的舍入让绒羽漏画一帧。
    const touching = feather ? s.lifeProgress >= featherPickup : age >= 3.4
    const collected = touching && (atWater < 0 || atWater >= 3)
    // 飞行路径以喙尖为准。阴云压低或细雨将至时，春燕贴水飞得更低。
    const lowFlight = (s.rain ?? 0) > .05 || (s.cloudCover ?? 0) > .68 ? .62 : .47
    const depth = lerp(feather ? 0 : .38, mudDepth, dive) * (1 - rise)
    const k = depthScale(s, depth) * 1.1
    const x = lerp(feather ? eave.x : s.w * 1.03, mudX, dive) + (eave.x - mudX) * rise
    const y = lerp(feather ? eave.y : s.shore * lowFlight, mudY, dive) + (eave.y - mudY) * rise
    c.save()
    if (feather) c.globalAlpha *= ease(age / .4)
    c.globalAlpha *= airFade(s, depth) * (1 - ease((age - 6.85) / .65))
    if (collected) splash(c, mudX, mudY, age - 3.4, .56 * depthScale(s, mudDepth))
    c.translate(x, y - 90 * rush - 18 * Math.sin(Math.PI * rise) - (feather ? 64 * Math.sin(Math.PI * dive) : 0))
    const heading = feather ? 2 * ease((age - 3.2) / .4) - 1 : 1
    c.rotate(heading * (-.38 + .94 * ease((age - 3.3) / .44) - .55 * rise))
    c.scale(k, k)
    swift(c, visit ? t : age, collected && age < 6.85, ease((age - 6.2) / .4), feather, heading)
    c.restore()
  }
}

export function sparrow(c, s, t, state, wind) {
  const { w, dock } = s
  // 脚落在栈桥两根木桩的顶面或远岸的屋脊上，飞越水道时逐渐改变大小。
  const post = [dock.width * 462 / 500, dock.base - 34 * dock.deckScale, 1]
  const back = [dock.width * 148 / 500, dock.base - 94 * dock.deckScale, .78]
  const eave = leftEave(s)
  const perches = [post, back]
  if (eave) perches.push([eave.x, eave.y - 38 * eave.size, 0])
  // 一次来访走完屋脊、近桩、远桩、屋脊。停留时长取决于天气，振翅仍按秒计。
  const visit = s.titleScreen && s.lifeProgress != null && eave
  const phase = visit ? s.lifeProgress * 3 : t / 6
  const current = (Math.floor(phase) + (visit ? 2 : 0)) % perches.length
  const a = perches[current], b = perches[(current + 1) % perches.length]
  const p = visit ? ease((phase % 1 - (current === 2 ? .03 : .38)) / .59) : ease((t % 6 - 4.3) / 1.7)
  const hop = Math.sin(Math.PI * p)
  const escape = ease(state.alarm / 1.12) * (1 - ease((state.alarm - 2.4) / 2.2))
  const x = lerp(a[0], b[0], p)
  const y = lerp(a[1], b[1], p) - hop * (a[2] && b[2] ? 74 : 125)
  const air = Math.max(hop, escape)
  const depth = lerp(lerp(a[2], b[2], p), .15, escape)
  const cover = s.snowCover ?? winterCover(s)
  const snowy = s.season === 'winter'
    ? Math.max(ease(((s.snow ?? 0) - .02) / .08), ease((cover - .15) / .15)) : 0
  // 冬雪天（含快览晴雪日）第二只麻雀独立停驻在近木桩一侧低头啄食，随 lifeAlpha 与积雪平滑显隐，不再随主麻雀瞬移。
  if (snowy > .02) {
    const mateDepth = lerp(post[2], .15, escape)
    const mk = .76 * depthScale(s, mateDepth)
    const mx = post[0] + 11 * mk
    const my = post[1] + mk
    const matePeck = (1 - ease(escape / .08)) * .58 * Math.max(0, Math.sin(t * 2.7)) ** 4
    c.save()
    c.globalAlpha *= airFade(s, mateDepth) * snowy
    c.translate(lerp(mx, -.05 * w, escape), lerp(my, -90, escape))
    c.scale((escape > 0 && state.alarm < 2.4 ? .9 : -.9) * mk, .9 * mk)
    sparrowBody(c, t + 1.3, escape, wind(mx), 0, matePeck, 0)
    c.restore()
  }
  const settled = 1 - ease(air / .08)
  const mainPeck = snowy * settled * .42 * Math.max(0, Math.cos(t * 2.2)) ** 4
  // 渡船经过河心或水面有动静时，落在木桩上的麻雀轻轻歪头张望。
  const glance = settled * (s.boat || s.prey ? .28 * Math.sin(t * 2.2) : 0)
  c.globalAlpha *= airFade(s, depth)
  c.translate(lerp(x, -.05 * w, escape), lerp(y, -90, escape))
  const k = .76 * depthScale(s, depth)
  c.scale(escape > 0 ? (state.alarm < 2.4 ? k : -k) : b[0] > a[0] ? -k : k, k)
  sparrowBody(c, t, air, wind(x), 0, mainPeck, glance)
}

// 以脚趾为原点，石面和龟背上的麻雀也用同一身羽毛。
export function sparrowBody(c, t, air, breeze, nap = 0, peck = 0, glance = 0) {
  c.translate(0, -15 - Math.sin(13 * t) * air * 4 + 4 * nap)
  for (const side of [-1, 1]) line(c, '#64362a', 2, side * 4, 5, side * 4, 15 - 9 * air, side * 4 - 4, 15 - 9 * air)
  c.rotate(-.65 * peck)
  line(c, '#583c30', 6, 6, -2, 25, -6 + 3 * Math.sin(t * 4) * (1 - nap) - 2 * Math.abs(breeze))
  oval(c, 0, 0, 15, 11, '#f5ddb2', -.16, '#633e2e')
  oval(c, 6, -3, 12, 7, '#855338', -.25)
  for (let i = 0; i < 3; i++) line(c, '#ffdba3', 1.6, 2 + 4 * i, -6, 6 + 4 * i, -2)
  if (air > .02) wings(c, t * 21, .72 * Math.sqrt(air), '#724736', '#af8555')
  c.translate(-10 + 7 * nap, -8 + 3 * nap)
  c.rotate((.23 * Math.sin(t * 3.4) + .5 * Math.max(0, Math.cos(t * 3)) ** 8 + glance) * (1 - nap) - 1.6 * nap - .6 * peck)
  oval(c, 0, 0, 10, 9, '#fff2cd', 0, '#6b4233')
  oval(c, 0, -4, 10, 6, '#8c4c2f', .07)
  oval(c, 3, 2, 3, 3, '#562f27')
  if (nap < .65) line(c, '#663026', 3, -14, 1, -8, 0)
  if (nap < .45) eye(c, -5, -1, 2.6)
  else line(c, '#522e1e', 1.6, -7, -1, -5, 0, -3, -1)
}

export function egret(c, s, t, state) {
  const visit = egretVisit(s)
  let lesson
  if (visit?.child && s.egretShower && s.season === 'summer') {
    // 整片浅滩一同靠近。给幼鸟、荷梗和右边的大白鹭留出一条没有鱼线的水路。
    const x = s.w * .6, y = s.shore + s.dock.water * (s.quiet ? .29 : .43)
    const unit = s.dock.pondScale
    lesson = { x, y, unit, ...egretLesson(s.lifeProgress) }
    c.save()
    c.globalAlpha *= airFade(s, waterDepth(s, y))
    c.translate(x, y)
    c.scale(unit, unit)
    drawLotusLesson(c, t, lesson)
    c.restore()
  }
  if (visit?.child) {
    c.save()
    wadingBird(c, s, t, state, true, false, lesson)
    c.restore()
  }
  wadingBird(c, s, t, state, false, !lesson && (visit?.caught ?? true), lesson)
}

// 按岸上的钓位选落脚处，收竿和提漂都不改变站位。
function egretBank(s) {
  if (!s.titleScreen || !s.fishingWindow) return s.w * .79
  const spot = fishingSpot(s)
  return spot < .8 * s.w ? .86 * s.w : Math.min(.79 * s.w, spot - 137 * villageScale(s))
}

function wadingBird(c, s, t, state, child, caught, lesson) {
  const { shore, w, dock } = s
  const step = lesson ? child ? lesson.chick : lesson.adult : 0
  const away = (state?.alarm ?? 10) % 17
  const visit = s.titleScreen && s.lifeProgress != null
  const progress = child ? (s.lifeProgress - .07) / .93 : s.lifeProgress
  const rise = visit ? 1 - ease(Math.min(progress, 1 - progress) / (lesson ? .18 : .24))
    : ease(away / 3) * (1 - ease((away - 4) / 3))
  const fly = Math.min(1, 6 * rise)
  const age = visit ? progress * 5 - (child ? .31 : 0) : t % 5
  const elapsed = visit ? age : t
  const stalk = !lesson && s.baskingSite?.drop > .48 ? shallowStalk(s.baskingSite, age, child, elapsed) : null
  const low = stalk?.low ?? 0
  let x = lesson ? lesson.x + ((child ? 0 : 76) + 15 * (1 - step)) * lesson.unit : egretBank(s) - (child ? w * .1 : 0)
  let y = lesson?.y ?? shore + dock.water * (child ? .095 : .14)
  if (stalk) {
    x = lerp(x, stalk.x, low)
    y = lerp(y, stalk.y, low)
  }
  // 蓄势后迅速伸颈，喙尖落到水面，捉到小鱼再慢慢收回。
  const strike = ease((age - 2.25) / .24) * (1 - ease((age - 2.54) / .57)) * (1 - fly)
  const dip = lesson ? 0 : strike * (child ? 1 - low : 1)
  const watch = stalk ? (.32 * stalk.wait + (child ? .44 * strike : 0)) * low : 0
  const down = lesson ? child ? lesson.lookDown : lesson.adultLook * .45 : watch
  const up = child && lesson ? lesson.lookUp : 0
  const headX = -28 - 16 * dip + 13 * fly + 5 * down
  const headY = -74 + dip * 52 + 29 * fly + 20 * down - 6 * up
  const depth = waterDepth(s, y)
  const size = child ? .76 : 1
  const standing = size * (lesson?.unit ?? lerp(depthScale(s, depth), s.baskingSite?.scale ?? 1, low))
  const distance = lerp(depth, .08, rise)
  const k = lerp(standing, size * depthScale(s, .08), rise)
  c.globalAlpha *= airFade(s, distance)
  if (rise < .05) {
    c.save()
    c.translate(x, y)
    c.scale(standing, standing)
    c.globalAlpha *= 1 - ease(rise / .05)
    oval(c, 0, 4, 26, 4, '#24363552')
    oval(c, 0, 13, 13, 2.5, '#d4e7e677')
    if (!lesson && !(stalk && child)) splash(c, -45, 0, age - 2.48, .47)
    if (stalk) drawShallowWater(c, t, stalk, caught)
    else if (visit && !lesson) {
      // 扑空时能看到鱼从喙尖下逃向深水。
      const flee = ease((age - 2.48) / .65)
      c.globalAlpha *= ease((age - 1.18) / .76) * (1 - (caught ? ease((age - 2.43) / .08) : flee))
      oval(c, -44 - 85 * flee, 3 + 10 * flee + Math.sin(t * 6), 7, 2.7, '#fa913f', -.08)
    }
    c.restore()
  }
  const destination = visit && progress > .5 ? -.06 : 1.06
  c.translate(lerp(x, w * destination, rise), lerp(y, shore * .29, rise) - Math.sin(Math.PI * rise) * 71)
  c.scale(!visit && away < 3.5 ? -k : k, k)
  for (const side of [-1, 1]) {
    const stride = stalk ? Math.sin(Math.PI * (side < 0 ? stalk.front : stalk.rear)) * low * (1 - fly) : 0
    const lift = stride + (side < 0 ? Math.sin(Math.PI * step) + (child && lesson ? lesson.lift : 0) : 0)
    const leg = side * (5 + (stalk?.spread ?? 0)) + fly * 27 - 9 * lift
    const foot = -29 * fly - 13 * lift
    line(c, '#2b3842', 2.6, side * 4, -31, leg - 3 + 10 * lift, -19 - 9 * fly - 5 * lift, leg, foot)
    line(c, '#c39d43', 2, leg, foot, leg + 8, foot + fly)
  }
  oval(c, 0, -33, 23, 12, '#ecf2ed', -.2, '#64869c')
  oval(c, 7, -34, 19, 9, '#bad6df', -.29)
  if (fly > 0) {
    c.save()
    c.translate(0, -34)
    wings(c, t * 9, 1.65 * fly, '#e9efeb', '#7691ac')
    c.restore()
  }
  c.beginPath()
  c.moveTo(-12, -33)
  c.bezierCurveTo(-39, -34, -2, -66 + 39 * dip + 17 * fly + 34 * down, headX, headY)
  stroke(c, '#53718c', 9)
  stroke(c, '#fffefa', 6.5)
  line(c, '#d2e8ed', 2.4, headX + 3, headY, headX + 21, headY + 6)
  oval(c, headX, headY, 9, 6, '#fffef6')
  eye(c, headX - 3, headY - 1, 1.8)
  c.translate(headX - 7, headY + 1)
  c.rotate(-1.76 * dip + .98 * up - 1.84 * down)
  if (up && lesson.open) {
    c.save()
    c.rotate(-.52 * lesson.open)
    line(c, '#bc7527', 2.8, 1, 1, -20, 2)
    c.restore()
  }
  c.beginPath()
  c.moveTo(0, -2)
  c.lineTo(-22, 2)
  c.lineTo(1, 2)
  fill(c, '#f3b42d', '#a26927')
  if (caught && age >= 2.5 && age < 3.7 && !fly) {
    const u = ease((age - 3.3) / .4)
    if (stalk) {
      c.translate(-20 + u * 18, 2)
      c.rotate(1.76 + .18 * Math.sin(28 * t))
      c.scale(1 - u, 1 - u)
      minnow(c, t)
    } else oval(c, -18 + u * 16, 2, 6, 2.3, '#efa04a', 1.3 + .5 * Math.sin(28 * t))
  }
}
