import { ease } from '../../environment/time.js'
import { eye, fill, lerp, line, oval, splash } from '../ink.js'
import { airFade, depthScale } from '../perspective.js'
import { villageScale } from '../village.js'

const ink = '#172638'
const white = '#fff9e4'

// 翼腕先抬，翼尖随后。转向河心时两翼从侧影里分开，露出白色肩斑。
function wing(c, phase, heading, front, side, beat) {
  const wrist = -9 - 11 * beat * Math.sin(phase)
  const tip = wrist - 6 - 14 * beat * Math.sin(phase - .64)
  const reach = side * (front + .26) - .42 * heading
  c.save()
  c.translate(0, -3)
  c.beginPath()
  c.moveTo(6 * heading, 1)
  c.quadraticCurveTo(4 * heading, wrist, 12 * reach, wrist)
  c.lineTo(29 * reach, tip)
  for (let i = 1; i <= 3; i++) {
    const x = 29 * reach - i * (4 * heading + side * 3 * front)
    c.lineTo(x, lerp(tip, wrist, .19 * i) + i * front)
    c.lineTo(x + 2 * heading, lerp(tip, wrist, .22 * i) + 2 + i * front)
  }
  c.quadraticCurveTo(9 * reach - 14 * heading, wrist + 7 * front, -10 * heading, 3)
  fill(c, side > 0 ? '#25527a' : '#2a3c56', ink, 1)
  c.beginPath()
  c.moveTo(5 * heading, 1)
  c.quadraticCurveTo(2 * heading, wrist, 16 * reach, wrist)
  c.quadraticCurveTo(9 * reach, wrist + 3, -7 * heading, 2)
  fill(c, white)
  c.restore()
}

export function magpie(c, scene, t) {
  const { w, h, shore, lifeProgress: p, yearIndex } = scene
  // 从左柳上掠过，朝观者兜半圈，再从题字左侧飞远。
  const high = yearIndex % 2
  const turn = Math.PI * ease((p - .38) / .24)
  const heading = Math.cos(turn), front = Math.sin(turn)
  const depth = .48 + .45 * Math.sin(Math.PI * p)
  const scale = 1.24 * depthScale(scene, depth)
  const crown = shore - 263 * villageScale(scene)
  // 在竖屏的柳梢上方提早回旋，展开的翼尖和尾羽都避开竹蝉的流苏。
  const inset = scene.titleScreen && scene.quiet ? .058 * ease((.86 - w / h) / .19) : 0
  const x = lerp(-66, w * ((high ? .226 : .257) - inset), Math.sin(Math.PI * p))
  const y = lerp(crown, h * (high ? .19 : .31), ease((p - .22) / .78)) - h * .1 * ease(1 - p / .2)
  const dropAt = .49
  const dropsBerry = scene.titleScreen && (yearIndex % 3 !== 0)
  const dropped = dropsBerry && p >= dropAt
  const phase = t * 21
  const beat = .24 + .76 * ease(.54 + .68 * Math.cos(3.4 * t)) * (1 - front)
  c.globalAlpha *= airFade(scene, depth)
  c.save()
  c.translate(x, y + scale * (Math.sin(t * 3.4) * 4 + Math.sin(phase) * beat * 1.4))
  c.scale(scale, scale)
  c.rotate(.23 * front + heading * (.33 - .55 * ease(p / .37)))

  // 长尾比头晚转一拍，转弯时尾羽短暂散开。
  const tail = Math.PI * ease((p - .41) / .25)
  const fan = Math.sin(tail)
  for (const i of [-1, 1, 0]) {
    const x = -(i ? 37 : 47) * Math.cos(tail) + i * fan * 9
    const y = -19 * fan + i * (3 + 5 * fan) + 2 * Math.sin(4 * t)
    line(c, ink, 5, -8 * heading, 0, x, y)
    line(c, i ? '#295171' : '#29858a', 2, -10 * heading, -1, x, y - 1)
  }
  wing(c, phase - .16, heading, front, 1, beat)
  oval(c, 0, 0, 15 - 6 * front, 8, ink)
  oval(c, -2 * heading, 2, 11 - 4 * front, 5, white)
  wing(c, phase, heading, front, -1, beat)
  c.translate(12 * heading, -5 + 2 * front)
  oval(c, 0, 0, 8, 7.5, ink)
  for (const side of [-1, 1]) {
    const visible = ease((.64 - side * heading) / .48)
    if (visible) eye(c, 3 * heading + side * 4.2 * front, -2, 2.2 * visible)
  }
  const beak = 16 * heading
  const tip = 1 + 6 * front
  c.beginPath()
  c.moveTo(4 * heading - 3 * front, -2)
  c.lineTo(beak, tip)
  c.lineTo(5 * heading + 3 * front, 3)
  fill(c, ink)
  if (!dropped) {
    line(c, '#633925', 1.5, beak, tip, beak - heading, tip + 4)
    oval(c, beak - heading, tip + 5, 3.9, 4, '#e8432a', 0, '#892f29')
    oval(c, beak - heading - 1, tip + 3.5, 1.3, 1, '#ffe6a4')
  }
  c.restore()

  // 部分年份喜鹊转身时红果脱口落水，在河面漾开一圈亮涟漪。
  if (dropped) {
    const startX = lerp(-66, w * ((high ? .226 : .257) - inset), Math.sin(Math.PI * dropAt))
    const startY = lerp(crown, h * (high ? .19 : .31), ease((dropAt - .22) / .78))
    const waterY = shore + scene.dock.water * .16
    const age = (p - dropAt) / .13
    const dropX = startX + Math.min(1, age) * 18 * scale
    if (age < 1) {
      const dropY = lerp(startY, waterY, age * age)
      const r = 3.4 * scale
      oval(c, dropX, dropY, r, r, '#e8432a', 0, '#892f29')
      oval(c, dropX - r * .25, dropY - r * .3, r * .32, r * .28, '#ffe6a4')
    } else {
      const ripple = (p - dropAt - .13) / .24
      if (ripple < 1) {
        splash(c, dropX, waterY, ripple, .68 * scale)
        if (ripple < .45) {
          c.save()
          c.globalAlpha *= 1 - ripple / .45
          oval(c, dropX, waterY, 2.8 * scale, 1.8 * scale, '#e8432a', 0, '#892f29')
          c.restore()
        }
      }
    }
  }
}
