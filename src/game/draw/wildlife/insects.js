import { ease } from '../../environment/time.js'
import { oval, fill, stroke, line, lerp, eye, splash } from './ink.js'

// 先计算停落位置，码头上的猫可以追踪蝴蝶，最后才在它前面画翅膀。
export function traceInsect(s, t, state) {
  const { dock, motion, w, h } = s
  const butterfly = s.life === 'butterfly'
  const u = (t + 2.8) % 13
  let x, y
  if (butterfly) {
    const { x: catX, y: catY, size } = dock.cat
    const visit = ease((u - 1.2) / 4.6) * (1 - ease((u - 6.3) / 4))
    x = lerp(w * .19, catX + 74 * size, visit) + (1 - visit) * 76 * Math.cos(3.1 * t)
    y = lerp(h * .165, catY - 74 * size, visit) + (1 - visit) * 35 * Math.sin(t * 3.7) + 6 * Math.cos(t * 7.6)
  } else {
    const phase = (t + 1.6) % 6
    const down = ease((phase - 1) / 1.8) * (1 - ease((phase - 2.8) / .6))
    x = w * .82 + 62 * Math.sin(.79 * t)
    y = s.shore + dock.water * .18 - 26 - (1 - down) * (126 + 40 * Math.sin(t * 2.5))
    const previousDip = state.dip
    state.dip = phase - 2.8
    if (previousDip < 0 && state.dip >= 0) {
      state.ringX = state.approach < .02 && state.alarm > 1.8 ? x + 8 : null
    }
  }

  // 靠近之后停在竿头。玩家一起手就松开，惊飞后拉开距离再回来。
  const resting = motion.tipX != null && !motion.flying && state.alarm > 2 ? ease((motion.idle - 4) / 2.8) : 0
  const circling = !butterfly && motion.tipX != null && !motion.flying ? motion.steady : 0
  state.approach = lerp(state.approach, Math.max(resting, circling), 1 - Math.exp(-state.dt * 4))
  state.rest = lerp(state.rest ?? 0, resting, 1 - Math.exp(-state.dt * 6))
  if (motion.tipX != null) {
    const orbit = 1 - state.rest
    x = lerp(x, motion.tipX - (butterfly ? 4 : 8) + orbit * (74 + 38 * Math.cos(t * 2.3)), state.approach)
    y = lerp(y, motion.tipY - (butterfly ? 13 : 26) - orbit * (42 + 29 * Math.sin(t * 2.3)), state.approach)
  }
  const burst = 130 * Math.min(state.alarm * 6, 1) * (1 - ease(state.alarm / 1.8))
  state.x = x + (butterfly ? -1 : 1) * .35 * burst
  state.y = Math.max(28, y - burst)
  if (butterfly) s.prey = { x: state.x, y: state.y }
}

export function butterfly(c, s, t, state) {
  c.translate(state.x, state.y)
  c.rotate(-.32 + .42 * Math.sin(t * 1.7) * (1 - state.rest))
  const wave = .5 + .5 * Math.sin(t * 26)
  const k = lerp(.28 + .72 * wave, .78 + .14 * Math.cos(t * 4), state.rest)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side * k, 1)
    oval(c, 10, 5, 10, 8, '#244871', .64, '#fffbd4')
    oval(c, 10, 5, 7, 6, '#61c8e9')
    oval(c, 15, 9, 2, 2, '#ffe378')
    c.beginPath()
    c.moveTo(1, 0)
    c.quadraticCurveTo(9, -23, 26, -19)
    c.bezierCurveTo(27, -3, 19, 5, 1, 0)
    fill(c, '#17304c', '#fff8e2')
    c.beginPath()
    c.moveTo(3, -1)
    c.quadraticCurveTo(8, -15, 19, -15)
    c.quadraticCurveTo(19, -2, 3, -1)
    fill(c, '#63ddff')
    line(c, '#134668', 1.1, 4, -2, 18, -11)
    for (let j = 0; j < 3; j++) oval(c, 23 - j * 2, -15 + 5 * j, 1.4, 1.4, '#dcfffa')
    c.restore()
    line(c, '#202d37', 1.4, 0, -6, side * 4, -13)
  }
  oval(c, 0, 1, 2.5, 10, '#213245')
}

export function dragonfly(c, s, t, state) {
  if (state.ringX != null) {
    splash(c, state.ringX, s.shore + s.dock.water * .18, state.dip, .46)
  }
  c.translate(state.x, state.y)
  const hovering = 1 - state.rest
  c.rotate(-.34 + hovering * .16 * Math.sin(t * 3.8))
  for (const side of [-1, 1]) {
    for (const i of [0, 1]) {
      c.save()
      c.scale(side, 1)
      c.rotate(-.27 + .45 * i + .2 * hovering * Math.sin(t * 39 + i))
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(14, -8, 35, -9, 35, -3)
      c.quadraticCurveTo(28, 4, 0, 0)
      fill(c, '#cbffffb8', '#316881')
      stroke(c, '#fff8c4', .65)
      line(c, '#407466', .7, 1, 0, 31, -4)
      oval(c, 30, -5, 2.6, .9, '#d05425')
      c.restore()
    }
  }
  for (let i = 0; i < 7; i++) oval(c, 0, 3 + i * 3.7, 2.6 - .16 * i, 3.2, '#dd4429', 0, '#652e25')
  oval(c, 0, -1, 4, 7, '#ef5a21', 0, '#6b3120')
  for (const side of [-1, 1]) {
    oval(c, 3 * side, -7, 3.3, 3.2, '#70d9c6', 0, '#324955')
    eye(c, 3 * side, -8, 1.7)
  }
}
