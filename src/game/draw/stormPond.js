import { pondWater } from '../environment/pond.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { fill, line, oval, stroke, wash } from './ink.js'
import { airFade, depthScale, waterDepth } from './perspective.js'

// 岩面固定在最低水位。水涨时只有水线往上移，石头、木桩都不动。
export function baskingSite(s) {
  const { drop, mud } = pondWater(s)
  const lane = s.titleScreen && s.quiet ? (s.h > s.w ? .34 : .43) : .63
  const y = s.shore + lane * s.dock.water
  const depth = waterDepth(s, y)
  const scale = Math.min(1.1 * s.dock.pondScale, depthScale(s, depth))
  const fall = 14
  return { x: s.dock.width + 96 * scale, y, depth, scale, drop, mud,
    waterline: (drop - 1) * fall, waterShift: drop * fall * scale }
}

// 横向的岩层被水磨出缺口。只画与水面齐平的顶面，右端留在薄水下。
function slab(c, mud, dark, exposed, wave) {
  c.beginPath()
  c.moveTo(-67, 1)
  c.quadraticCurveTo(-63, -4, -55, -5)
  c.lineTo(-40, -6)
  c.lineTo(-32, -4)
  c.lineTo(-21, -7)
  c.bezierCurveTo(-12, -8, -12, -5, 7, -8)
  c.lineTo(16, -10)
  c.lineTo(43, -9)
  c.quadraticCurveTo(48, -6, 62, -6)
  c.lineTo(66, -3)
  c.lineTo(57, 0)
  c.lineTo(37, 1)
  c.lineTo(47, 3)
  c.quadraticCurveTo(41, 6, 17, 5)
  c.lineTo(6, 8)
  c.lineTo(-13, 7)
  c.lineTo(-28, 10)
  c.quadraticCurveTo(-39, 11, -50, 8)
  c.lineTo(-44, 6)
  c.lineTo(-59, 6)
  c.closePath()
  fill(c, '#174c4d68')
  if (!exposed) return
  c.clip()
  const edge = 19 * exposed - 9
  c.beginPath()
  c.moveTo(-70, -12)
  c.lineTo(70, -12)
  c.lineTo(70, edge - 10)
  c.lineTo(36, edge - 6 + wave)
  c.quadraticCurveTo(10, edge + 1, -13, edge - 2)
  c.lineTo(-39, edge + wave)
  c.lineTo(-70, edge - 7)
  c.closePath()
  fill(c, '#737a72')
  c.clip()
  const shade = mixColor('#717470', '#273852', dark)
  const warm = mixColor('#b4a78f', '#5f6374', dark)
  c.globalAlpha *= .88
  fill(c, wash(c, -35, -15, -30, 15, warm, mixColor('#968f7e', '#454654', dark), shade))
  c.beginPath()
  c.moveTo(-61, -2)
  c.lineTo(-14, -8)
  c.lineTo(47, -9)
  c.lineTo(21, -3)
  c.lineTo(6, -4)
  c.lineTo(-34, 3)
  fill(c, '#fae5ba52')
  // 裂隙、浅色矿脉和一小片青苔沿岩层延伸。
  line(c, '#f2dfb478', 1.2, -20, -3, -12, -4, -6, -4, 10, -7, 26, -7)
  line(c, '#403c356b', 1.2, -36, 9, -22, 5, -27, 3, -11, 1)
  line(c, '#5d554362', 1.4, 25, 7, 39, 2, 31, 1, 49, -4)
  line(c, '#ffedb970', 1, 35, 3, 26, 2, 14, 4)
  for (const [x, y] of [[-7, 4], [1, 3], [-48, 5], [25, -1], [36, -6], [31, -5]]) {
    oval(c, x, y, 2, .7, '#46483861', -.16)
  }
  for (const [x, y, r] of [[-52, 0, 9], [-42, 2, 6], [-34, 1, 3], [49, -3, 5]]) {
    oval(c, x, y, r, 1.8, '#586541aa', -.09)
    oval(c, x - 2, y - .9, r * .6, .8, '#b7bf69aa')
  }
  if (mud) {
    c.globalAlpha *= mud
    line(c, '#80563cc9', 3.5, -58, 4, -40, 5, -24, 7, -4, 4, 10, 5, 44, 1)
    line(c, '#dbad71', 1.3, -54, 2, -40, 3, -24, 5, -4, 2, 8, 3, 40, 0)
  }
}

export function drawBaskingStone(c, s, t) {
  const { x, y, scale, depth, drop, mud } = s.baskingSite
  if (drop <= .35) return
  const skim = ease((drop - .35) / .65)
  const exposed = ease((drop - .68) / .32)
  const wave = Math.sin(t * 2.4)
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  c.globalAlpha *= airFade(s, depth) * skim
  c.lineJoin = c.lineCap = 'round'
  // 浅水下先透出暗色，退到石顶才有岩纹。涨水时水膜从边缘漫回去。
  c.save()
  slab(c, mud, s.darkness, exposed, wave)
  c.restore()
  oval(c, -62, 9, 7, 1.8, '#354e4399', -.1)
  oval(c, -56, 12, 3.5, 1, '#7a7564ac')
  oval(c, 44, 8, 10, 1.7, '#40535580', -.14)
  c.globalAlpha *= 1 - .5 * s.darkness
  oval(c, 49 + 5 * wave, 1, 16, 1, '#7db8ad86', -.05)
  line(c, '#edf5dacf', 1.2, 36 + 6 * wave, 2, 52, 1, 66 + 2 * wave, 1)
  line(c, '#fff4ccad', 1.2, -75, 4, -61 + 3 * wave, 5, -48 + 6 * wave, 5)
  oval(c, -18 + 7 * wave, 9, 18, 1, '#eef9d891')
  oval(c, 9 + 6 * wave, -7, 12, .8, '#ecf9df93')
  c.restore()
}

// 一截细梢被外侧的荷叶挂住。先画水里的鱼，再让小叶片挡住它。
export function drawFishShelter(c, scene, t, x, y, ebb) {
  const { seconds, days } = scene.stormStory
  const linger = 1 - ease((days - 12) / 23) * ease((ebb - 5) / 12)
  if (!linger) return
  const drift = 1 - ease((seconds + .1) / 1.6)
  const hide = ease((seconds - .2) / 1.65)
  const swim = Math.min(ebb, seconds - 2)
  const out = ease((swim - .68) / 3.4)
  const dark = scene.darkness
  c.save()
  c.translate(x - 72, y - 27)
  c.globalAlpha *= linger
  if (swim < 4.1 && scene.life !== 'egret') {
    c.save()
    c.globalAlpha *= .8 * ease(1 + seconds / 1.2) * (1 - out) * (1 - dark * .45)
    c.translate(-106 * (1 - hide) - 143 * out, 8 - 5 * hide + (6 - 3 * hide) * Math.sin(t * 2) - 36 * out)
    c.scale(1 - 2 * ease(swim / .68), 1)
    const sway = 4 * Math.sin(t * 9)
    c.beginPath()
    c.moveTo(-7, 0)
    c.lineTo(-18, sway - 5)
    c.lineTo(-18, sway + 5)
    fill(c, '#ea7325')
    oval(c, 0, 0, 11, 5, '#ff8c26', -.06, '#994623')
    oval(c, 1, -2, 6, 1.3, '#ffe098')
    oval(c, 7, -1, 1.5, 1.5, '#45212b')
    line(c, '#b9f5f89c', 1.1, -21, -3, -6, -2, 7, -4)
    c.restore()
  }
  c.globalAlpha *= ease((seconds + .22) / .86)
  c.translate(-90 * drift, -42 * drift)
  c.rotate(.23 + .76 * drift + .055 * Math.sin(t * 2.7))
  oval(c, 2, 6, 52, 8, '#0d343657')
  line(c, '#593d2c', 4.6, -44, -7, -5, 2, 49, 0)
  line(c, '#cc9966', 1.6, -44, -8, -5, 1, 49, -1)
  const leaf = mixColor('#6f9f36', '#97542a', ease(days / 18))
  for (const [base, tilt] of [[-6, .27], [20, -.48], [32, -.02]]) {
    c.save()
    c.translate(base, 1)
    c.rotate(tilt)
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(-14, -14, -33, -3)
    c.quadraticCurveTo(-13, 11, 0, 0)
    fill(c, mixColor(leaf, '#25483b', dark))
    stroke(c, '#354729', 1.2)
    line(c, '#f7e8a799', 1.3, -2, 0, -24, -2)
    c.restore()
  }
  c.restore()
}
