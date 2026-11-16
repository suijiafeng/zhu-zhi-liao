import { clamp } from '../utils.js'
import { ease } from './time.js'

const pulse = age => age < 0 ? 0 : 5 * Math.sin(20 * age) * Math.exp(-4 * age)

// 两次跳跃保持相近的速度，时段宽裕时把多出的时间留给伏在叶面上的青蛙。
export function frogVisit(t, duration) {
  const jump = Math.min(.58, duration * .11)
  const start = Math.min(1.8, duration * .16)
  const land = start + jump
  const dive = duration - Math.min(3.15, duration * .38)
  const hit = dive + jump
  const up = clamp((t - start) / jump, 0, 1)
  const down = clamp((t - dive) / jump, 0, 1)
  const kick = Math.sin(Math.PI * (up + down))
  const rest = dive - land - jump
  const breath = clamp((t - land - .25 * jump) / rest, 0, 1)
  // 头顶到脚尖约 36 个绘制单位。先露眼睛，落水后短暂潜入，再探一次头。
  const after = (t - hit) / (duration - hit)
  const peek = t < land ? ease(t / (.6 * start))
    : ease((after - .1) / .23) * ease((.82 - after) / .25)
  return {
    u: 1 - up + down, kick,
    sink: (41 - 20 * peek) * (1 - ease(up / .25) + ease((down - .8) / .2)),
    crouch: ease(1 - Math.abs(t - dive) / (.7 * jump)) + ease(1 - Math.abs(t - land) / (.4 * jump)),
    puff: Math.sin(Math.PI * Math.max(1, Math.round(rest / 1.8)) * breath) ** 2,
    bob: pulse(t - land) - pulse(t - dive), splashAge: t - hit,
  }
}
