import { daysPerYear, seasons } from './seasons.js'
import { ease } from './time.js'

// 和右岸提竹篓的人同岁。用春初算整年，交接时只有人的年纪归零。
export function inheritanceAt(worldDay) {
  const years = Math.max(0, (worldDay - (seasons.spring.start - 1)) / daysPerYear)
  const generation = Math.floor(years / 60)
  const age = years - generation * 60
  const grown = ease(age / 14)
  const old = ease((age - 32) / 23)
  return {
    years, generation, age, grown, old,
    size: .75 + .25 * grown - .045 * old,
    bracelet: 1 - ease((age - 7) / 7),
  }
}
