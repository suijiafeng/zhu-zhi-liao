import { ease } from '../../environment/time.js'
import { bead } from '../waterDrops.js'
import { eye, line, oval, stroke, tau, wash } from '../ink.js'

// 叶面与喙尖都相对小白鹭站定处定位，镜头大小不影响接住水珠的位置。
function lotus(c, t, { bend, turn }) {
  const y = -121 + 7 * bend
  oval(c, -98, 0, 16, 3, '#1d545a60')
  c.beginPath()
  c.moveTo(-98, 0)
  c.quadraticCurveTo(-75, -67, -80, y)
  stroke(c, '#416e37', 4)
  stroke(c, '#b6c46c', 1.5)
  c.save()
  c.translate(-80, y)
  c.rotate(.19 * bend)
  oval(c, 0, 0, 46, 11, wash(c, 0, -11, 0, 11, '#499a57', '#a9cc52'), 0, '#365825')
  for (let i = 0; i < 8; i++) line(c, '#edffad99', 1, 0, 0, 44 * Math.cos(i * .79), 10 * Math.sin(i * .79))
  // 青蛙在叶心转身，后腿一蹬，荷叶又向幼鸟一侧低下去。
  const side = 2 * turn - 1
  c.translate(-9 + 11 * turn, -2 - 8 * Math.sin(Math.PI * turn))
  c.scale(.72, .72)
  oval(c, 0, -11, 20, 12, '#88bf34', -.25 * side, '#284f32')
  oval(c, 11 * side, -8, 9, 7 + Math.sin(5 * t), '#fff2b1')
  oval(c, -10 * side, -7, 11, 6, '#6b9f30', -.46 * side, '#2e642b')
  line(c, '#ddea8c', 3, -16 * side, 0, 1, 0, -3 * side, -7)
  line(c, '#5c872c', 4, 8 * side, -10, 13 * side, 0, 22 * side, 0)
  oval(c, 10 * side, -19, 15, 7, '#82b931', 0, '#31531e')
  oval(c, 11 * side, -24, 7, 7, '#ffeb8b', 0, '#31531e')
  eye(c, 13 * side, -25, 4)
  c.restore()
}

function ring(c, x, age, width) {
  if (age <= 0 || age >= 1) return
  c.save()
  c.globalAlpha *= 1 - age ** 2
  const r = 4 + age * width
  c.beginPath()
  c.ellipse(x, 0, r, r * .15, 0, 0, tau)
  stroke(c, '#f2ffda', 1.8)
  c.restore()
}

function orangeFish(c, t, { hide, peek, escape }) {
  // 先游入石缝，等脚步停下，才往回探头。
  c.save()
  c.globalAlpha *= 1 - ease((escape - .8) / .2)
  c.translate(39 - 108 * hide + 22 * peek + 128 * escape, 6 + 8 * escape + 1.5 * Math.sin(6 * t))
  c.scale(2 * peek - 1, 1)
  line(c, '#f98725', 4, -18, -3, -11, 0, -18, 3)
  oval(c, 0, 0, 13, 5.5, '#ff891b', 0, '#b44d1e')
  oval(c, 1, 2, 7, 2, '#ffd47c')
  eye(c, 7, -1, 1.8)
  c.restore()
  oval(c, -75, 4, 24, 10, '#495958')
  oval(c, -71, 1, 20, 7, '#9e9f7d')
  oval(c, -57, 10, 14, 5, '#646f66', -.12)
}

export function drawLotusLesson(c, t, pose) {
  const { first, firstFall, second, catchFall, swallow } = pose
  lotus(c, t, pose)
  orangeFish(c, t, pose)
  ring(c, 71, pose.adultWave, 65)
  ring(c, -4, pose.chickWave, 65)
  ring(c, -35, pose.dropWave, 43)
  // 沿叶脉滚到叶尖后自由落体。第二颗到达张开的喙尖，随合嘴收住。
  if (firstFall < 1) bead(c, -62 + 27 * first, -125 + 16 * first + 109 * firstFall ** 2, 5, 1 - firstFall)
  if (swallow < 1) bead(c, -79 + 44 * second - 3 * catchFall, -117 + 8 * second + 40 * catchFall ** 2,
    5.5 * (1 - swallow), second - .3 * catchFall)
}
