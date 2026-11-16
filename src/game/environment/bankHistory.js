import { seedFor } from './random.js'
import { ease } from './time.js'

// 冬末叠入的春景已经是下一年。提前用同一年的石块，免得过了春初再跳一次。
export function bankYear(scene, season) {
  if (!scene.titleScreen || scene.worldSeed == null || scene.yearIndex == null) return
  return scene.yearIndex + Number(scene.season === 'winter' && season === 'spring')
}

// 桥脚四处石料轮流修补，其余地方保留原来的苔痕。可以直接查到许多年以后的状态。
export function bridgeHistory(seed, year) {
  const pattern = seedFor(seed, 0xb82)
  const interval = 7 + pattern % 5
  const first = 4 + (pattern >>> 8) % 4
  return Array.from({ length: 4 }, (_, index) => {
    const order = (index + (pattern >>> 16)) % 4
    const start = first + order * interval
    const cycle = interval * 4
    const repaired = year < start ? null : start + Math.floor((year - start) / cycle) * cycle
    const age = repaired == null ? year : year - repaired
    return {
      fresh: repaired == null ? 0 : 1 - ease(age / 7),
      moss: ease(age / 12),
      pattern: seedFor(pattern, index),
    }
  })
}
