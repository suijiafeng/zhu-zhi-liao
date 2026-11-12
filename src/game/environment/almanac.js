import { sceneOptions } from '../environment.js'
import { MODS } from '../scenarios.js'
import { seasons, daysPerYear, seasonForDay } from './seasons.js'
import { waterOptions } from './water.js'
import { daylight, periods } from './time.js'
import { seedFor } from './random.js'

// 合并所有彩头允许的水道，保留静湖、江流等专属场景。这里不引入倍率或玩法事件。
const options = new Map()
for (const mod of MODS) {
  if (mod.w <= 0) continue
  for (const { season, period, weather, weight } of sceneOptions(mod.id)) {
    const key = season + '/' + period
    if (!options.has(key)) options.set(key, new Map())
    const fronts = options.get(key)
    if (!fronts.has(weather)) fronts.set(weather, { weather, weight, waters: [] })
    const { waters } = fronts.get(weather)
    for (const id of waterOptions(mod.id, weather)) if (!waters.includes(id)) waters.push(id)
  }
}

export function scenicOptions(season, period) {
  return options.get(season + '/' + period).values()
}

// 太阳时的十个窗口。分界落在两个代表时刻之间，以日出日落和午夜为界。
const names = Object.keys(periods)
const edges = [0, 4, 6, 8.6, 11, 13.25, 15.7, 18, 20, 22, 24]
export const slotsPerDay = names.length

export function sunlight(day, hour) {
  const half = 6 + 1.08 * Math.cos((day + hour / 24 - 172) * 2 * Math.PI / daysPerYear)
  const distance = Math.abs(hour - 12)
  const solarHour = distance <= half
    ? 12 + (hour - 12) * 6 / half
    : hour < 12 ? hour * 6 / (12 - half) : 24 - (24 - hour) * 6 / (12 - half)
  return { ...daylight(solarHour), hour, solarHour }
}

export function windowAt(dayIndex, solarHour) {
  const i = edges.findIndex(edge => edge > solarHour) - 1
  const duration = edges[i + 1] - edges[i]
  const age = solarHour - edges[i]
  return { slot: dayIndex * slotsPerDay + i, age, duration, progress: age / duration }
}

// 同一季冬天跨年，年底不重置积雪或猫的年龄。
export function dateAt(seed, slot) {
  const dayIndex = Math.floor(slot / slotsPerDay)
  const day = 1 + ((dayIndex % daysPerYear) + daysPerYear) % daysPerYear
  const period = names[slot - dayIndex * slotsPerDay]
  const growingYear = Math.floor((dayIndex + 1 - seasons.spring.start) / daysPerYear)
  return {
    dayIndex, day, season: seasonForDay(day), period, hour: periods[period].hour,
    plantSeed: seedFor(seed, growingYear), visualSeed: seedFor(seed ^ 0x334ef3, slot),
  }
}
