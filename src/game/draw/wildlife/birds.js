import { ease } from '../../environment/time.js'
import { oval, lerp, eye, line, fill, stroke, splash } from '../ink.js'
import { airFade, depthScale, waterDepth } from '../perspective.js'

// 近翼幅度稍大，翼尖的反向动作滞后于腕部。
function wings(c, phase, size, color, rim) {
  for (const side of [-1, 1]) {
    c.save()
    c.scale(size * (side < 0 ? .68 : 1), size)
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
  const stride = (t / 20 + .43) % 1
  const unit = depthScale(s, .26)
  const x = s.w + 32 * unit - (s.w + 280 * unit) * stride
  for (let i = -3; i <= 3; i++) {
    const phase = t * 6.3 - Math.abs(i) * .93 + i * .31
    const depth = .26 + .014 * i
    const k = depthScale(s, depth)
    c.save()
    c.globalAlpha *= airFade(s, depth)
    c.translate(x + Math.abs(i) * 70 * unit, s.shore * .31 + i * 38 * unit + Math.sin(t * .7 + i * .26) * 12)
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
    const depth = .38 + .14 * Math.cos(p) + .05 * i
    const k = depthScale(s, depth)
    const beat = Math.cos(32 * t + i * 2)
    const level = s.shore * (.35 + .12 * i) + 55 * Math.sin(p * 3.1) + 16 * Math.sin(p * 9)
    c.save()
    c.globalAlpha *= airFade(s, depth)
    c.translate(s.w * (.5 + .42 * Math.sin(p)), level - rise)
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

function leftEave(s) {
  return s.eaves.find(eave => eave.x > s.w * .19 && eave.x < s.w * .34)
    ?? s.eaves.find(eave => eave.x < s.w * .5)
}

function swift(c, t, mud, fold) {
  c.beginPath()
  c.moveTo(-16, 1)
  c.quadraticCurveTo(-8, -8, 1, -3)
  c.lineTo(23, -8)
  c.lineTo(9, 0)
  c.lineTo(25, 7)
  c.quadraticCurveTo(-1, 5, -16, 1)
  fill(c, '#1d3448')
  wings(c, t * 14, .77 - fold * .64, '#243b51')
  oval(c, -4, 3, 8, 2.3, '#e6ddd0')
  oval(c, -11, 1, 3, 2, '#db5727')
  if (mud) oval(c, -17, 3, 3.6, 2.4, '#96553a', -.2, '#592d20')
}

export function swallow(c, s, t, state) {
  const eave = leftEave(s)
  if (!eave) return
  const mudX = Math.max(.35 * s.w, eave.x + s.w * .075)
  const mudY = s.shore + .028 * s.dock.water
  const mudDepth = waterDepth(s, mudY)
  const rush = Math.sin(Math.PI * Math.min(state.alarm / 3, 1))
  for (let i = 0; i < 2; i++) {
    const age = (t + 2.1 + 4.7 * i) % 11
    if (age > 7.5) continue
    const dive = ease(age / 3.4)
    const rise = ease((age - 3.4) / 3.2)
    const atWater = state.alarm - (age - 3.4)
    const collected = age >= 3.4 && (atWater < 0 || atWater >= 3)
    // 飞行路径以喙尖为准。先离开观者向对岸俯冲，再向前收翅钻入檐下。
    const depth = lerp(.38, mudDepth, dive) * (1 - rise)
    const k = depthScale(s, depth) * 1.1
    const x = lerp(s.w * 1.03, mudX, dive) + (eave.x - mudX) * rise
    const y = lerp(s.shore * .47, mudY, dive) + (eave.y + 6 * eave.size - mudY) * rise
    c.save()
    c.globalAlpha *= airFade(s, depth) * (1 - ease((age - 6.85) / .65))
    if (collected) splash(c, mudX, mudY, age - 3.4, .56 * depthScale(s, mudDepth))
    c.translate(x, y - 90 * rush - 18 * Math.sin(Math.PI * rise))
    c.rotate(-.38 + .94 * ease((age - 3.3) / .44) - .55 * rise)
    c.scale(k, k)
    c.translate(16, -1)
    swift(c, age, collected && age < 6.85, ease((age - 6.2) / .4))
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
  const current = Math.floor(t / 6) % perches.length
  const a = perches[current], b = perches[(current + 1) % perches.length]
  const p = ease((t % 6 - 4.3) / 1.7)
  const hop = Math.sin(Math.PI * p)
  const escape = ease(state.alarm / 1.12) * (1 - ease((state.alarm - 2.4) / 2.2))
  const x = lerp(a[0], b[0], p)
  const y = lerp(a[1], b[1], p) - hop * (a[2] && b[2] ? 74 : 125)
  const air = Math.max(hop, escape)
  const depth = lerp(lerp(a[2], b[2], p), .15, escape)
  c.globalAlpha *= airFade(s, depth)
  c.translate(lerp(x, -.05 * w, escape), lerp(y, -90, escape))
  const k = .76 * depthScale(s, depth)
  c.scale(escape > 0 ? (state.alarm < 2.4 ? k : -k) : b[0] > a[0] ? -k : k, k)
  c.translate(0, -15 - Math.sin(13 * t) * air * 4)
  for (const side of [-1, 1]) line(c, '#64362a', 2, side * 4, 5, side * 4, 15 - 9 * air, side * 4 - 4, 15 - 9 * air)
  line(c, '#583c30', 6, 6, -2, 25, -6 + 3 * Math.sin(t * 4) - 2 * Math.abs(wind(x)))
  oval(c, 0, 0, 15, 11, '#f5ddb2', -.16, '#633e2e')
  oval(c, 6, -3, 12, 7, '#855338', -.25)
  for (let i = 0; i < 3; i++) line(c, '#ffdba3', 1.6, 2 + 4 * i, -6, 6 + 4 * i, -2)
  if (air > .02) wings(c, t * 21, .72 * Math.sqrt(air), '#724736', '#af8555')
  c.translate(-10, -8)
  c.rotate(.23 * Math.sin(t * 3.4) + .5 * Math.max(0, Math.cos(t * 3)) ** 8)
  oval(c, 0, 0, 10, 9, '#fff2cd', 0, '#6b4233')
  oval(c, 0, -4, 10, 6, '#8c4c2f', .07)
  oval(c, 3, 2, 3, 3, '#562f27')
  line(c, '#663026', 3, -14, 1, -8, 0)
  eye(c, -5, -1, 2.6)
}

export function egret(c, s, t, state) {
  const { shore, w, dock } = s
  const x = w * .79, y = shore + dock.water * .14
  const away = state.alarm % 17
  const rise = ease(away / 3) * (1 - ease((away - 4) / 3))
  const fly = Math.min(1, 6 * rise)
  const age = t % 5
  // 蓄势后迅速伸颈，喙尖落到水面，捉到小鱼再慢慢收回。
  const dip = ease((age - 2.25) / .24) * (1 - ease((age - 2.54) / .57)) * (1 - fly)
  const headX = -28 - 16 * dip + 13 * fly
  const headY = -74 + dip * 52 + 29 * fly
  const depth = waterDepth(s, y)
  const standing = depthScale(s, depth)
  const distance = lerp(depth, .08, rise)
  const k = depthScale(s, distance)
  c.globalAlpha *= airFade(s, distance)
  if (rise < .05) {
    c.save()
    c.translate(x, y)
    c.scale(standing, standing)
    c.globalAlpha *= 1 - ease(rise / .05)
    oval(c, 0, 4, 26, 4, '#24363552')
    oval(c, 0, 13, 13, 2.5, '#d4e7e677')
    splash(c, -45, 0, age - 2.48, .47)
    c.restore()
  }
  c.translate(lerp(x, w * 1.06, rise), lerp(y, shore * .29, rise) - Math.sin(Math.PI * rise) * 71)
  c.scale(away < 3.5 ? -k : k, k)
  for (const side of [-1, 1]) {
    const leg = side * 5 + fly * 27
    line(c, '#2b3842', 2.6, side * 4, -31, leg - 3, -19 - 9 * fly, leg, -29 * fly)
    line(c, '#c39d43', 2, leg, -29 * fly, leg + 8, -28 * fly)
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
  c.bezierCurveTo(-39, -34, -2, -66 + 39 * dip + 17 * fly, headX, headY)
  stroke(c, '#53718c', 9)
  stroke(c, '#fffefa', 6.5)
  line(c, '#d2e8ed', 2.4, headX + 3, headY, headX + 21, headY + 6)
  oval(c, headX, headY, 9, 6, '#fffef6')
  eye(c, headX - 3, headY - 1, 1.8)
  c.translate(headX - 7, headY + 1)
  c.rotate(-1.76 * dip)
  c.beginPath()
  c.moveTo(0, -2)
  c.lineTo(-22, 2)
  c.lineTo(1, 2)
  fill(c, '#f3b42d', '#a26927')
  if (age >= 2.5 && age < 3.7 && !fly) {
    const u = ease((age - 3.3) / .4)
    oval(c, -18 + u * 16, 2, 6, 2.3, '#efa04a', 1.3 + .5 * Math.sin(28 * t))
  }
}
