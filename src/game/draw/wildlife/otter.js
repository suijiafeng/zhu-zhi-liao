import { seedFor } from '../../environment/random.js'
import { ease } from '../../environment/time.js'
import { eye, fill, lerp, line, oval, splash, stroke, wash } from '../ink.js'
import { airFade, depthScale, waterDepth } from '../perspective.js'

const rim = '#543329'
const coat = '#995732'

function face(c, turn, blink) {
  for (const side of [-1, 1]) {
    oval(c, side * 30, -14, 7.8, 8.4, coat, 0, rim)
    oval(c, side * 30, -14, 4, 4.8, '#edab80')
  }
  c.beginPath()
  c.moveTo(-36, 2)
  c.bezierCurveTo(-35, -35, 35, -35, 36, 2)
  c.bezierCurveTo(36, 34, -36, 34, -36, 2)
  fill(c, wash(c, 0, -26, 0, 22, '#da9958', coat, '#74402c'), rim, 1.8)
  oval(c, -11, -20, 8, 1.8, '#ffe1a78a', -.29)
  oval(c, -22, -15, 2.6, 1.6, '#fff5c38a', -.49)
  c.translate(turn * 5, 0)
  oval(c, 0, 12, 26, 12, '#f5ca91')
  for (const side of [-1, 1]) {
    const x = side * 16
    if (blink) {
      c.beginPath()
      c.moveTo(x - 4, -1)
      c.quadraticCurveTo(x, -6, x + 4, -1)
      stroke(c, '#311e19', 2.7)
    } else eye(c, x, -3, 4.6)
    oval(c, side * 24, 5, 5.5, 2.6, '#ed8873')
    oval(c, side * 8, 9, 11, 8, '#fff0c1')
    for (const i of [-1, 1]) {
      line(c, '#ffecc7', 1.35, side * 17, 11 + 2 * i, side * 41, 11 + 7 * i)
      oval(c, side * (11 + i * 2), 10 + i, 1, 1, '#754332')
    }
    c.beginPath()
    c.moveTo(0, 7)
    c.quadraticCurveTo(0, 16, side * 7, 13)
    stroke(c, rim, 1.6)
  }
  oval(c, 0, 5, 6.8, 4.6, '#352823')
  oval(c, -2, 3, 2.5, 1, '#fff1d2')
}

function treasure(c, turn, spiral) {
  c.save()
  c.rotate(turn * .48)
  if (spiral) {
    oval(c, 0, 0, 14, 12, '#80c9bc', -.3, '#fff8d9')
    c.beginPath()
    c.arc(0, 0, 8, 0, Math.PI * 1.5)
    c.arc(0, -3, 5, Math.PI * 1.5, Math.PI * 3)
    stroke(c, '#fff8d9', 2.6)
  } else {
    // 扇贝的棱从铰合处展开，两只爪子始终扣在贝缘。
    for (let i = -2; i <= 2; i++) {
      c.save()
      c.translate(0, 9)
      c.rotate(i * .43)
      oval(c, 0, -10, 5, 11, '#ff9c69', 0, '#fff1c0')
      line(c, '#ffffdd', 1.5, 0, -5, 0, -17)
      c.restore()
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 16
    oval(c, x, 4, 8, 7.5, '#75412c', 0, rim)
    for (const i of [-1, 0, 1]) oval(c, x + 4 * i, 2, 1.6, 2.7, '#d6945a', side * .25)
  }
  c.restore()
}

// 先露眼睛，捧起贝壳左右端详，再把宝贝抱回水里。起伏只移动身体，水线留在原处。
export function otter(c, s, t) {
  const home = s.titleScreen && s.dayIndex == null
  // 夏渡让鸭后，等船尾和队尾过去再探头。下潜前接回原进度，渡船离场时不会跳帧。
  const wait = home && s.duckCrossing ? .48 : 0
  const p = wait && s.lifeProgress < .79 ? Math.max(0, s.lifeProgress - wait) * .79 / (.79 - wait) : s.lifeProgress
  const peek = ease((p - .04) / .12)
  const rise = ease((p - .22) / .12)
  const dive = ease((p - .79) / .115)
  const hold = ease((p - .31) / .105) * (1 - ease((p - .735) / .085))
  const variant = seedFor(s.worldSeed, s.yearIndex)
  const side = variant & 1 ? 1 : -1
  // 捧起贝壳时顺势朝左侧码头望一眼，和栈桥上的猫彼此打量。
  const glance = hold * ease((p - .42) / .14) * ease((.68 - p) / .12)
  const turn = lerp(side * (Math.sin((p - .36) * 16) * hold + .75 * (peek - rise)), -.95, glance)
  const blink = Math.abs(p - .2) < .008 || Math.abs(p - .64) < .014 || dive > .14
  const y = s.shore + s.dock.water * (s.h > s.w ? .22 : .29)
  const depth = waterDepth(s, y)
  const size = Math.max(.68, depthScale(s, depth) * 1.13)
  // 夏天避开河心的鸭群，短横屏也让出「开始」按钮。栈桥外至少留出一只头的宽度。
  const nearDock = !home ? 0 : s.season === 'summer' ? 1 : ease((s.w / s.h - 1.36) / .38)
  const center = lerp(s.w * .54, Math.max(s.w * .364, s.dock.width + 76 * size), nearDock)
  const drift = -35 * (1 - rise) + 24 * dive + 4 * Math.sin(t * 1.2)
  const x = center + size * side * drift * (1 - .6 * nearDock)
  const visible = peek * (1 - dive)
  s.otter = visible > .15 ? { x, y, visible } : null
  c.translate(x, y)
  c.scale(size, size)
  c.globalAlpha *= airFade(s, depth)
  oval(c, 0, 4, 38 * visible, 6, '#0b37445e')
  for (let i = 0; i < 2; i++) {
    const r = (t * .48 + i * .5) % 1
    c.save()
    c.globalAlpha *= visible * Math.sin(r * Math.PI)
    c.beginPath()
    c.ellipse(0, 1, 33 + 40 * r, 4 + 8 * r, 0, -.4, 3.64)
    stroke(c, '#faffdfa8', 1.7)
    c.restore()
  }
  c.save()
  c.beginPath()
  c.rect(-90, -110, 180, 110)
  c.clip()
  c.translate(0, 31 - 41 * peek - 45 * rise + 87 * dive + Math.sin(t * 3.4) * 1.9)
  oval(c, 0, 44, 29, 39, coat, 0, rim)
  oval(c, 0, 41, 19, 31, '#ffe0a8')
  c.save()
  c.rotate(.21 * turn + .34 * side * dive)
  face(c, turn, blink)
  c.restore()
  c.translate(turn * 6, 70 - hold * (32 + 3 * Math.cos(t * 4)))
  treasure(c, turn, variant & 2)
  c.restore()
  oval(c, 0, 0, 32 * visible, 1.5, '#dcf9e4c2')
  splash(c, 0, 0, (p - .87) * (s.lifeDuration ?? 13), .64)
}
