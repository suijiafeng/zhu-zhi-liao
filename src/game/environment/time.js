import { clamp } from '../utils.js'

// 取能看清日出、日落或月色的代表时刻。首页按连续的小时数计算天光。
export const periods = {
  predawn: { name: '凌晨', hour: 2 },
  dawn: { name: '拂晓', hour: 5.5 },
  early: { name: '清晨', hour: 7.2 },
  morning: { name: '上午', hour: 10 },
  noon: { name: '正午', hour: 12 },
  afternoon: { name: '下午', hour: 14.5 },
  dusk: { name: '黄昏', hour: 16.9 },
  evening: { name: '入夜', hour: 19 },
  night: { name: '晚上', hour: 21 },
  late: { name: '深夜', hour: 23 },
}

export function ease(n) {
  const p = clamp(n, 0, 1)
  return p * p * (3 - 2 * p)
}

export function daylight(hour) {
  const darkness = ease((Math.abs(hour - 12) - 4) / 4)
  return { hour, darkness, night: darkness >= .5 }
}

// 白天活动的动物和依赖阳光的天象在日出后渐显，落日前淡去。
export const sunlit = ({ solarHour }) => ease(6 - Math.abs(solarHour - 12))
