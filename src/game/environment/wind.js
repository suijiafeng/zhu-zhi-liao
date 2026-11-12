import { clamp } from '../utils.js'
import { daysPerYear } from './seasons.js'

// 以连续日数推进两组不同周期的气流，跨年不停，hour 也可回溯至前一天。
export function windAt(dayIndex, hour, seed = 0) {
  const angle = 2 * Math.PI * (dayIndex + hour / 24) / daysPerYear + (seed >>> 0) / 2 ** 32
  return Math.tanh(2.8 * (Math.cos(41.39 * angle) + .53 * Math.cos(62.71 * angle)))
}

// 首页的春风、秋风从右岸吹来。对局只读取风景种子，不推进任何随机序列。
export function windDirection({ titleScreen, visualSeed = 0 }, season) {
  if (titleScreen) return season === 'spring' || season === 'autumn' ? -1 : 1
  return Math.imul(visualSeed, 0x9e3779b1) < 0 ? -1 : 1
}

// 春风时断时续，夏季和冬季的风较稳，秋风的间歇最明显。
const lulls = { spring: .5, summer: .24, autumn: .88, winter: .12 }

export function windField(scene, t, gustTicks = 0) {
  const { w, season, nextSeason = season, seasonMix = 0, windStrength, titleScreen, visualSeed = 0, shelter = 0 } = scene
  const direction = scene.windDirection ??
    (windDirection(scene, season) * (1 - seasonMix) + windDirection(scene, nextSeason) * seasonMix)
  const lull = scene.dayOfYear ? .52 : titleScreen
    ? lulls[season] * (1 - seasonMix) + lulls[nextSeason] * seasonMix
    : .12 + .76 * ((visualSeed >>> 16) & 255) / 255
  const offset = titleScreen || scene.dayOfYear ? 0 : (visualSeed & 255) * .037
  // 同一阵风先拂过上风岸，再传到另一侧。暴风中仍有持续的底风。
  return x => {
    const phase = t + offset - direction * (x - w / 2) / (440 + 490 * windStrength)
    const pause = (.5 + .5 * Math.sin(phase * .94)) ** 2
    const sway = .95 + .19 * Math.sin(phase * 2.3) + .13 * Math.cos(phase * 3.9)
    const speed = windStrength * sway * (1 - lull * pause * (1 - .72 * shelter))
    const age = 150 - gustTicks - (.5 + direction * (x / w - .5)) * 22
    const rush = clamp(Math.min(age / 13, (82 - age) / 29), 0, 1)
    return direction * Math.min(1, speed + rush * .94)
  }
}
