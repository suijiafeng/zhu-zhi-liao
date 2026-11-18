import { ease } from './time.js'

export const leapSeconds = .86

// 第十五个春天，白额举起爪子，鱼却没跳。逐日看时，偶尔也会遇上这一天。
export function koiVisit(scene, t) {
  const duration = scene.lifeDuration
  const dry = scene.yearIndex % 16 === 14 && (scene.dayIndex == null || scene.dayIndex % 3 === 0)
  const age = t - duration * .29
  const hit = age - leapSeconds
  const flight = Math.min(.58, .09 * duration)
  const time = (hit - flight) / Math.min(3.4, duration * .36)
  return { age, dry, hit, flight, time }
}

// 猫用鱼真正落水的时刻计时。直接从中途打开，也能接住同一次水花。
export function washPose(visit, cat) {
  const { time, dry, hit, flight } = visit
  const ready = ease((hit + .6) / .55) * ease((1 - time) / .24)
  const small = cat.id === 'blaze' && cat.age < 1
  const ginger = cat.id === 'ginger'
  const recoil = dry ? 0 : ease(hit / flight) * ease((.33 - time) / .31)
  const lick = ginger ? ease((time - .14) / .18) * ease((.94 - time) / .16) : 0
  const lift = small || ginger ? 0 : ease((hit + .16) / flight) * ease((.96 - time) / .17)
  const rub = dry ? 0 : lift * ease(time / .2) * ease((.77 - time) / .15)
  return {
    lick, lift, rub, small,
    hide: small ? ready : 0, flinch: ginger ? recoil : 0,
    close: dry ? 0 : Math.max(recoil, rub),
    lookDown: dry ? lift * ease(time / .26) : 0,
    stroke: rub * (.5 - .5 * Math.cos(4 * Math.PI * time)),
  }
}
