import { sunlight, windowAt } from './almanac.js'
import { createWeather } from './annualWeather.js'
import { homeEnvironment } from './home.js'
import { daysPerYear, previewAtDay, seasons } from './seasons.js'
import { seedFor } from './random.js'
import { windAt } from './wind.js'

const storms = new Map()
const fierce = s => (s.weather === 'storm' || s.weather === 'thunderstorm') && s.rain > .95 && s.windStrength > .85

// 快览把整季压进一天。只在两本天气表同时风急雨骤的午后折枝，并避开新桃苗生长期。
function findStorm(seed, first, cycle) {
  const forecast = createWeather(seed)
  const preview = day => homeEnvironment(previewAtDay(day), seed)
  for (let year = first; year < first + 8; year++) {
    if (year >= cycle && year % cycle < 15) continue
    const start = year * daysPerYear
    for (let d = seasons.summer.start; d < seasons.autumn.start; d++) {
      const day = start + d - 1
      if (!fierce(preview(day + .5))) continue
      for (const hour of [12, 15, 17.7]) {
        // 风向反转时横风短暂停歇，即使雨很大也不折枝。
        if (Math.abs(windAt(day, hour, seed)) < .7) continue
        const when = day + hour / 24
        const { slot, progress } = windowAt(day, sunlight(d, hour).solarHour)
        const slow = forecast(slot).at(progress)
        if (!fierce(slow)) continue
        const quick = preview(when)
        if (quick.weather === slow.weather && fierce(quick)) return when
      }
    }
  }
  return null
}

// 一根老枝有八个夏天容易折断。若都躲过去，就留到下一轮。按树龄直接定位，
// 最晚一次折枝距下一轮至少 19 年，届时旧伤已经长合。晴夏也缓存，避免逐帧翻查。
export function peachStorm(seed, year, pattern = seedFor(seed, 0x9a63)) {
  const mature = 16 + (pattern >>> 16) % 6
  if (year < mature) return null
  const cycle = 76 + (pattern >>> 4) % 9
  const interval = 26 + (pattern >>> 8) % 10
  const first = year - (year - mature) % interval
  const key = seed + '/' + first
  if (!storms.has(key)) {
    if (storms.size >= 4) storms.delete(storms.keys().next().value)
    storms.set(key, findStorm(seed, first, cycle))
  }
  return storms.get(key)
}
