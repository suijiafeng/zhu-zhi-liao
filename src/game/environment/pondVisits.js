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

// 上石时按两只爪子先后搭上石沿的时刻起跳。下水后先漂一段，浮萍碰脚才醒。
function sparrowRide(up, out, exit) {
  const hop = ease((up - .31) / .11)
  const next = ease((up - .47) / .11)
  const perch = ease((up - 1.18) / .3)
  const wake = ease((out - .52) / .12)
  return {
    hop, next, perch, wake,
    peck: Math.sin(2 * Math.PI * clamp(up / .31, 0, 1)) ** 4,
    nap: ease((up - 1.5) / .38) * (1 - wake),
    drift: ease((out - .25) / .4),
    contact: ease((out - .42) / .1) * (1 - ease((out - .54) / .11)),
    wobble: pulse((out - .29) * exit),
    depart: ease((out - .76) / .21),
    dive: ease((out - .82) / .18),
  }
}

// 先伸颈攀上石头，在石顶歇一歇，再抬头晒背。夏日多留一段给背上的麻雀。
export function turtleVisit(t, duration, passenger = false) {
  const entry = Math.min(5.8, duration * .3)
  const exit = passenger ? Math.min(9, duration * .46) : Math.min(5.6, duration * .4)
  const up = t / entry
  const out = (t - duration + exit) / exit
  const climb = 1 - ease(up)
  const slide = passenger ? ease((out - .12) / .22) : ease((out - .27) / .41)
  const reach = .96 * ease(up / .28) - .69 * ease((up - .56) / .44)
  const bask = ease((up - 1) / .48)
  const shift = ease((t / duration - .44) / .07) * ease((.61 - t / duration) / .06)
  const tuck = ease(out / (passenger ? .12 : .24))
  const stretch = (reach + (.68 + .05 * Math.sin(t * 1.9)) * bask - .19 * shift) * (1 - tuck)
  return { climb, slide, stretch, shift, tuck, splashAge: (out - (passenger ? .26 : .48)) * exit,
    rider: passenger ? sparrowRide(up, out, exit) : null }
}

// 雨后的浅滩。两圈脚步的水纹相撞后，第一滴落水，第二滴落进幼鸟嘴里。
export function egretLesson(p) {
  const move = (start, span) => ease((p - start) / span)
  const adult = move(.19, .08), chick = move(.26, .08)
  const first = move(.3, .1), second = move(.51, .1)
  const firstFall = clamp((p - .4) / .07, 0, 1)
  const catchFall = clamp((p - .61) / .06, 0, 1)
  return {
    adult, chick, lift: move(.38, .06) - move(.72, .06),
    adultLook: move(.34, .1) - move(.63, .09),
    lookDown: move(.47, .05) - move(.54, .05),
    lookUp: move(.56, .06) - move(.695, .08),
    open: move(.615, .035) - move(.67, .025),
    adultWave: (p - .27) / .21, chickWave: (p - .34) / .21, dropWave: (p - .47) / .14,
    turn: move(.49, .07),
    bend: first - move(.4, .05) + second - move(.61, .05),
    first, firstFall, second, catchFall, swallow: move(.67, .025),
    hide: move(.34, .08), peek: move(.45, .07), escape: move(.65, .18),
  }
}
