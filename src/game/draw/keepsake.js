import { keepsakeAt } from '../environment/keepsake.js'
import { fill, line, wash } from './ink.js'

// 与 cicada.webp 的 720 × 480 原画对齐，避开蝉脸、绿漆箍和筒下的蝴蝶结。
function bamboo(c, { patina, scratch, notch }) {
  c.save()
  c.beginPath()
  c.moveTo(290, 258)
  c.quadraticCurveTo(334, 249, 349, 218)
  c.lineTo(382, 211)
  c.bezierCurveTo(386, 234, 448, 216, 462, 182)
  c.lineTo(508, 160)
  c.bezierCurveTo(456, 227, 499, 328, 543, 355)
  c.lineTo(496, 370)
  c.bezierCurveTo(483, 332, 443, 369, 421, 380)
  c.quadraticCurveTo(366, 342, 343, 390)
  c.bezierCurveTo(311, 389, 274, 304, 290, 258)
  c.clip()
  // 竹节磨亮的地方仍透光，背阴处渐渐变成琥珀色。
  c.globalAlpha = patina * .58
  c.fillStyle = wash(c, 392, 207, 442, 382, '#632305', '#c27321', '#722909', '#421312')
  c.fillRect(270, 147, 286, 254)
  c.lineCap = c.lineJoin = 'round'
  c.globalAlpha = scratch
  line(c, '#ffe1a0', 6, 312, 354, 329, 335, 341, 332)
  line(c, '#73300b', 5, 310, 351, 327, 332, 340, 329)
  c.globalAlpha = notch
  line(c, '#ffdf88', 5, 432, 347, 453, 335, 456, 339, 475, 326)
  line(c, '#662311', 4, 430, 344, 451, 332, 454, 336, 473, 323)
  c.restore()
}

// 薄纸顺着翅脉贴，原画的纹理仍从补片底下透出。三针赭线压住裂口。
function mend(c, strength, x, y, angle, size) {
  if (!strength) return
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(size, size)
  c.globalAlpha = strength
  c.lineJoin = c.lineCap = 'round'
  c.beginPath()
  c.moveTo(-51, -4)
  c.quadraticCurveTo(-30, -23, 13, -16)
  c.quadraticCurveTo(36, -14, 52, 9)
  c.lineTo(34, 15)
  c.lineTo(32, 12)
  c.quadraticCurveTo(-17, 26, -51, -4)
  c.closePath()
  fill(c, '#fac77994', '#c1803dac', 2)
  line(c, '#885226', 2.5, -39, -5, -6, -2, 12, 3, 39, 5)
  for (const [x, y, slant] of [[-17, -3, 4], [0, 0, -1], [17, 4, -3]]) {
    line(c, '#fcf1ba', 7, x - slant + 1, y - 6, x + slant + 1, y + 10)
    line(c, '#a54c25', 5, x - slant, y - 8, x + slant, y + 8)
  }
  c.restore()
}

// 在单独的透明画布上画一次；source-atop 保留原画轮廓和纸翅的透明度。
export function paintKeepsake(ctx, image, years = 0) {
  const { width, height } = ctx.canvas
  ctx.save()
  ctx.setTransform(width / 720, 0, 0, height / 480, 0, 0)
  ctx.drawImage(image, 0, 0, 720, 480)
  if (years > 0) {
    const marks = keepsakeAt(years)
    ctx.globalCompositeOperation = 'source-atop'
    bamboo(ctx, marks)
    mend(ctx, marks.upperPatch, 125, 65, .16, 1)
    mend(ctx, marks.lowerPatch, 180, 244, -.36, .77)
    ctx.globalAlpha = .43 * marks.faded
    ctx.beginPath()
    ctx.moveTo(100, 340)
    ctx.lineTo(273, 391)
    ctx.lineTo(273, 415)
    ctx.lineTo(348, 414)
    ctx.lineTo(344, 379)
    ctx.quadraticCurveTo(370, 341, 421, 379)
    ctx.quadraticCurveTo(490, 330, 498, 373)
    ctx.lineTo(496, 453)
    ctx.lineTo(100, 480)
    fill(ctx, '#edaf74')
  }
  ctx.restore()
}

// 局部正 Y 沿棉线。两股短线一长一短，三道缠线里压着一匝金线。
export function drawKnot(ctx, amount) {
  if (!amount) return
  ctx.save()
  ctx.globalAlpha *= amount
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(-6.6, 4.8)
  ctx.quadraticCurveTo(-4.6, 1.6, 0, .3)
  ctx.quadraticCurveTo(5, 1, 6.6, 7.2)
  ctx.lineWidth = 3.4
  ctx.strokeStyle = '#63200f'
  ctx.stroke()
  ctx.lineWidth = 1.9
  ctx.strokeStyle = '#df5029'
  ctx.stroke()
  for (let i = -1; i <= 1; i++) {
    const y = i * 2.6
    ctx.beginPath()
    ctx.moveTo(-3.3, y + .6)
    ctx.quadraticCurveTo(.3, y + 1, 3.3, y - .6)
    ctx.lineWidth = 3.8
    ctx.strokeStyle = '#6c210c'
    ctx.stroke()
    ctx.lineWidth = 2.2
    ctx.strokeStyle = i ? '#c53718' : '#ffcc77'
    ctx.stroke()
    line(ctx, i ? '#ff9263' : '#ffefc9', .95, -2.1, y, -.5, y - .2)
  }
  ctx.restore()
}
