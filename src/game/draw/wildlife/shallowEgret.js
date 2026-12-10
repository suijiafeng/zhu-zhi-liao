import { ease } from '../../environment/time.js'
import { fill, lerp, line, oval, stroke } from '../ink.js'

// 两脚交替往前迈。最后一步停在浅石缺口的右侧，鱼留在能游动的水里。
export function shallowStalk(site, age, child, elapsed = age) {
  const low = ease((site.drop - .48) / .45)
  // 对局里捕鱼会循环，脚步只走一次。
  const front = ease((elapsed - 1.08) / .39)
  const rear = ease((elapsed - 1.56) / .4)
  const wait = ease((age - 1.4) / .58) * (1 - ease((age - 2.23) / .22))
  const stride = child ? 9 : 12
  const x = site.x + ((child ? 187 : 126) + stride * (2 - front - rear)) * site.scale
  const y = site.y + (site.waterline - (child ? 18 : 2)) * site.scale
  return { x, y, low, front, rear, wait, spread: 12 * (front - rear) * low, age, elapsed, child }
}

function ripple(c, x, age) {
  if (age < 0 || age >= .64) return
  const width = 2 + 33 * age
  c.save()
  c.globalAlpha *= 1 - age / .64
  c.beginPath()
  c.ellipse(x, 1, width, width * .16, 0, .12, 5.7)
  stroke(c, '#edfff2', 1.3)
  c.restore()
}

export function minnow(c, t) {
  const flick = Math.sin(19 * t)
  c.beginPath()
  c.moveTo(-4, 0)
  c.lineTo(-11, -3 + 2 * flick)
  c.lineTo(-10, 3 + 2 * flick)
  fill(c, '#e76a21', '#ae5031', .8)
  oval(c, 0, 0, 7, 3.4, '#ff902c', 0, '#ad4728')
  line(c, '#ffdd7f', 1.2, -4, -1, 1, -2, 3, -1)
  oval(c, 4, -.6, 1, 1, '#4c2c23')
}

// 橙鱼从石边游到喙尖。喙尖入水那一帧换到嘴里，扑空时鱼贴着脚边蹿向河心。
export function drawShallowWater(c, t, { age, elapsed, child, spread, front, rear }, caught) {
  // 后脚跟上时，前脚的水纹留在原处。
  ripple(c, -5 - spread, elapsed - 1.47)
  ripple(c, 5, elapsed - 1.96)
  if (child || (caught && age >= 2.5)) return
  const out = ease((age - 1.22) / 1.2)
  const flee = caught ? 0 : ease((age - 2.42) / .8)
  const alpha = ease((age - 1.07) / .38) * (1 - ease((flee - .61) / .39))
  if (!alpha) return
  // 白鹭向左挪步时，鱼仍沿石前往右游。等尾鳍绕过石尖，再贴近喙下的水线。
  const x = -45 - 38 * (1 - out) - 12 * (2 - front - rear) + 124 * flee
  const bend = ease((out - .72) / .28)
  const y = 1 + (1 - bend) * (19 + 2 * Math.sin(8 * t)) - 36 * flee
  c.save()
  c.globalAlpha *= alpha
  c.translate(x, y)
  c.rotate(-.12 - .72 * Math.sin(Math.PI * bend) - .32 * flee)
  minnow(c, t)
  line(c, '#dcfffeac', 1.2, -14 - 17 * flee, 1, -7, 1.5, 1, 1)
  c.restore()
}
