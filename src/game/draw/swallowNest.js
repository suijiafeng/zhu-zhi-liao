import { mixColor } from './color.js'
import { fill, line, oval } from './ink.js'
import { airFade } from './perspective.js'

export function leftEave(s) {
  return s.eaves.find(eave => eave.x > s.w * .19 && eave.x < s.w * .34)
    ?? s.eaves.find(eave => eave.x < s.w * .5)
}

// 和飞燕共用檐口坐标。巢沿在瓦当下，紧贴窗楣。
export function swallowHome(s) {
  const eave = leftEave(s)
  if (!eave) return
  const { x, y, size } = eave
  return { x, y: y + (s.titleScreen ? 10 : 6) * size, size }
}

function nestlings(c, { darkness = 0, shelter = 0 }, { young, brood }, t) {
  const peek = young * (1 - darkness) * (1 - shelter)
  if (peek <= 0) return
  c.save()
  c.globalAlpha *= Math.min(1, peek * 3)
  for (let i = 0; i < brood; i++) {
    const phase = t * 3.2 + i * 2.4
    const call = Math.max(0, Math.sin(phase)) ** 3
    const x = (i - (brood - 1) / 2) * 5.8
    const y = 2.7 - peek * (4 + 1.9 * call)
    oval(c, x, y + 1.8, 2.4, 2.7, '#dfc8a6')
    oval(c, x, y, 2.8, 2.5, '#263449', 0, '#978479')
    oval(c, x + .7, y - .6, .53, .53, '#fffad2')
    c.beginPath()
    c.moveTo(x - 1.8, y + .6)
    c.lineTo(x + 2.9, y - .3 - call)
    c.lineTo(x + 1.2, y + 1.7 + call)
    fill(c, '#ffbc42')
  }
  c.restore()
}

function patchedRim(c, s, { mud, wet, feather }, ink) {
  // 雨中剥落的泥粒从缺口甩出。后来的新泥沿着同一处断面一点点压实。
  const { seconds } = s.stormStory
  if (seconds < 2.4) {
    for (let i = 0; i < 4; i++) {
      const p = seconds - .16 - i * .31
      if (p <= 0 || p >= 1) continue
      c.save()
      c.globalAlpha *= Math.sin(Math.PI * p)
      oval(c, 5 + i + (s.windSpeed ?? 0) * p * 21, 2 + p * p * 43, 1.9, 1.2, '#a87548', i + p * 5, ink)
      c.restore()
    }
  }
  if (!mud) return
  c.save()
  c.globalAlpha *= mud
  const clay = mixColor(mixColor('#ca8250', '#704334', wet), ink, s.darkness * .5)
  for (let i = -1; i <= 1; i++) {
    oval(c, 6 + 2.6 * i, 2.2 - i * .7, 2.4, 1.8, clay, -.31, ink)
  }
  line(c, mixColor('#f0c286', '#a5795d', s.darkness), .75, 3.6, 2.4, 6, 1.5, 9, 1)
  c.restore()
  if (feather) {
    c.save()
    c.globalAlpha *= feather
    oval(c, 8, -.9, 5, 1.6, mixColor('#fff7d4', '#b7afb4', s.darkness), -.57, '#956943')
    line(c, '#e6b567', .8, 3, 2, 12, -3.2)
    c.restore()
  }
}

export function drawSwallowNest(c, s, t) {
  const nest = s.nest
  if (!nest?.built) return
  const home = swallowHome(s)
  if (!home) return
  const { x, y, size } = home
  const ink = mixColor('#4b3025', '#101728', s.darkness)
  const straw = mixColor('#f5ce80', '#ac8467', s.darkness)
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.globalAlpha *= airFade(s, 0) * nest.built
  c.lineCap = 'round'
  if (nest.sideNest) {
    c.save()
    c.globalAlpha *= nest.sideNest
    c.translate(-23, -.8)
    c.scale(.85, .85 * nest.sideNest)
    oval(c, 0, 3, 9.5, 5.5, ink)
    oval(c, 0, -.4, 9.6, 2.3, '#281d20', 0, ink)
    for (let i = -2; i <= 2; i++) oval(c, 3.2 * i, 3.7 - .6 * i * i, 2.9, 2, '#a87853', -.21 * i)
    line(c, straw, 1.1, -12, 2, -5, 3, 4, 6)
    c.restore()
  }
  c.scale(.5 + .5 * nest.built, nest.built)
  oval(c, 0, 3, 11, 6, '#10152566')
  oval(c, -nest.chip, 0, 10.5 - nest.chip, 2.7, '#251d22', 0, ink)
  nestlings(c, s, nest, t)
  c.beginPath()
  c.moveTo(-11, -1)
  c.quadraticCurveTo(-5, 2, 3, 1)
  c.lineTo(6, .7 + 3 * nest.chip)
  c.lineTo(10.5, -.8)
  c.bezierCurveTo(9, 9, -8, 11, -11, -1)
  fill(c, mixColor('#995939', '#593931', s.darkness), ink, 1)
  line(c, straw, .8, -12, 1.5, -4, 4.5, 3, 6)
  for (const { side, depth, wet, alpha, straw: length } of nest.layers) {
    c.save()
    c.scale(side, 1)
    c.globalAlpha *= alpha
    const rim = mixColor('#dd975d', ink, .26 * depth + .42 * wet + .25 * s.darkness)
    for (let i = -3; i <= 3; i++) {
      const x = i * (2.7 - .4 * depth)
      const y = 1.8 + depth * 2 - .2 * i * i + .26 * Math.sin(length + i * 4)
      const dip = side * i === 2 ? 3 * nest.chip : 0
      oval(c, x, y + dip, 1.9, 1.3, rim, -.16 * i)
    }
    line(c, straw, .9, 1, 3 + depth * 2, 8, 2 + depth, 11 + length, 3 + depth)
    oval(c, -9, depth * 2, 4, 1.3, mixColor('#fff4d6', ink, .36 * depth + .34 * s.darkness), .46)
    c.restore()
  }
  if (nest.storm) patchedRim(c, s, nest.storm, ink)
  c.restore()
}
