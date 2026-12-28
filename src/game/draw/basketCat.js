import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { fill, line, oval, stroke, tau } from './ink.js'

function basketCoat(kind, dark) {
  if (kind === 'silver') return mixColor('#b4c4ce', '#687989', dark)
  if (kind === 'tabby') return mixColor('#b99266', '#694e36', dark)
  if (kind === 'tuxedo') return mixColor('#3e485c', '#1c2334', dark)
  if (kind === 'calico') return mixColor('#f0c588', '#9c7148', dark)
  return mixColor('#ff9828', '#aa5125', dark)
}

// 沿钓位右侧两级石阶小跑过来。用脚下走过的距离定步幅，坐稳才探头嗅竹篓。
export function drawBasketCat(c, { cat, age, catch: bite }, ink, rim, dark) {
  const { distance } = cat
  const move = ease(distance / 6)
  const step = Math.sin(distance * tau / 13) * move
  const sniff = (1 - move) * (1 - bite) * Math.max(0, Math.sin(age * 1.6)) ** 3
  const coat = basketCoat(cat.coat, dark)
  const y = -6 + Math.abs(step) * .9
  c.save()
  c.globalAlpha *= cat.alpha
  c.translate(cat.x, cat.y)
  if (cat.leaving) c.scale((move > .5 ? -1 : 1) * Math.max(.55, Math.abs(1 - 2 * move)), 1)
  oval(c, 1, 0, 8, 1.4, '#28243173')
  for (const side of [-1, 1]) {
    const x = side * (3 + 2 * move)
    line(c, ink, 2.8, x, y, x + side * 2 * step, -1)
    oval(c, x + side * 2 * step, -1, 1.9, 1.2, rim)
  }
  const tail = -5 - 7 * move + 1.8 * Math.sin(3 * age)
  c.beginPath()
  c.moveTo(4, y)
  c.bezierCurveTo(7, 1, 15, -2, 12, tail)
  stroke(c, ink, 4)
  stroke(c, coat, 2.3)
  oval(c, 12, tail, 1.6, 1.8, rim)
  oval(c, 1, y, 6 + move, 6 - 2 * move, coat, 0, ink)
  oval(c, -2, y + 1, 2.3, 3.7, rim)
  // 鱼一出水便竖起耳朵，抬起下巴看向竿尖。
  c.translate(-3 - 3 * move - 1.5 * sniff, y - 6 + 3 * move + 2 * sniff - 1.6 * bite)
  c.rotate(.44 * bite - .31 * sniff)
  c.beginPath()
  c.moveTo(-5, -1)
  c.lineTo(-5, -7)
  c.lineTo(-1, -4)
  c.lineTo(1, -4)
  c.lineTo(5, -7)
  c.lineTo(5, 0)
  c.bezierCurveTo(4, 7, -7, 5, -5, -1)
  fill(c, coat, ink, 1.3)
  if (cat.blaze) line(c, rim, 2.3, -1, -3.5, -1.7, -.5)
  oval(c, -4, 2, 2.6, 1.6, rim)
  oval(c, -3, -.4, 1, 1.4, ink)
  c.restore()
}
