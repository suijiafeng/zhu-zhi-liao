import { clamp } from '../utils.js'
import { dateAt, scenicOptions, slotsPerDay } from './almanac.js'
import { climateOptions, localClimate } from './climate.js'
import { pickWeighted } from './nature.js'
import { seedFor } from './random.js'
import { seasonOrder } from './seasons.js'
import { ease } from './time.js'
import { currentBetween } from './water.js'
import { isSevereWeather, weatherAt, weatherTypes } from './weather.js'

// 生长年决定梅雨、秋燥和冬雪的倾向，同一股湿气通常会停留两三天。
// 各种合法天气均有机会，抽取只用观景自己的种子。
function forecast(date) {
  const { season, day, dayIndex, plantSeed } = date
  const annual = seedFor(plantSeed ^ 0x7213, seasonOrder.indexOf(season)) / 2 ** 32
  const front = seedFor(plantSeed, Math.floor(dayIndex / 3)) / 2 ** 32
  const wet = (annual - .5) * 1.65 + (front - .5) * 2.4 + (day >= 162 && day < 190 ? .7 : 0)
  const choices = []
  for (const option of scenicOptions(season, date.period)) {
    const sky = weatherTypes[option.weather]
    const bias = sky.rain || sky.snow ? 1 : sky.fog ? .5 : option.weather === 'clear' ? -1 : 0
    const rarity = isSevereWeather(option.weather) ? .28 : 1
    choices.push({ ...option, weight: option.weight * rarity * Math.exp(bias * wet) })
  }
  const { weather, waters } = pickWeighted(choices, { visualSeed: date.visualSeed })
  // 大多数时候沿着同一条水道，偶尔受天气影响改变流速。
  const waterSeed = seedFor(plantSeed ^ 0x430b, dayIndex)
  const waterId = waters[waterSeed % waters.length]
  return { ...date, weather, waterId, visualSeed: seedFor(date.visualSeed, 1) }
}

// 只留当前窗口附近的预报。积雪按过去两天的降雪和融雪推算，任意时刻进入都能接上。
export function createWeather(seed) {
  const cache = new Map()
  function at(slot) {
    if (!cache.has(slot)) {
      if (cache.size >= 32) cache.delete(cache.keys().next().value)
      cache.set(slot, forecast(dateAt(seed, slot)))
    }
    return cache.get(slot)
  }
  function conditions(slot) {
    const now = at(slot)
    if (now.climate) return now
    const base = { ...now, ...weatherAt(now.weather) }
    const wet = weatherTypes[at(slot - 1).weather].rain || weatherTypes[at(slot - 2).weather].rain
    const air = climateOptions(base).filter(air => wet || !air.afterRain)
    now.climate = localClimate(base, pickWeighted(air, { visualSeed: seedFor(now.visualSeed, 7) }))
    return now
  }

  function snowAt(slot) {
    let depth = 0, melt = 0
    for (let i = 1; i <= 2 * slotsPerDay; i++) {
      const id = at(slot - i).weather
      if (weatherTypes[id].snow) depth += (id === 'blizzard' ? .7 : .34) * (1 - melt)
      melt += id === 'clear' ? .19 : .064
      if (melt >= 1 || depth >= 1) break
    }
    return clamp(depth, 0, 1)
  }

  return slot => {
    const now = conditions(slot), before = conditions(slot - 1), next = conditions(slot + 1)
    const startCover = snowAt(slot), endCover = snowAt(slot + 1)
    return {
      sample: { ...now, ...weatherAt(now.weather), ...now.climate, snowCover: (startCover + endCover) / 2 },
      at(progress) {
        // 过渡发生在时段两端，正中保留完整天气，动物在风暴抵达前离岸。
        const incoming = progress < .5
        const a = incoming ? before : now, b = incoming ? now : next
        const p = incoming ? progress : progress - 1
        const boundary = a.season !== b.season
        const bias = boundary && a.season === 'winter' ? .5 : boundary && b.season === 'winter' ? -.5 : 0
        const mix = ease(.5 + p / (boundary ? .3 : .62) + bias)
        const blend = key => a.climate[key] + (b.climate[key] - a.climate[key]) * mix
        const weather = weatherAt(a.weather, b.weather, mix)
        const arrive = ease((p + .48) / .18), leave = 1 - ease((p - .30) / .18)
        const shelter = Math.max(isSevereWeather(a.weather) ? leave : 0, isSevereWeather(b.weather) ? arrive : 0)
        const cold = Math.max(weatherTypes[a.weather].snow ? leave : 0, weatherTypes[b.weather].snow ? arrive : 0)
        return {
          ...weather, shelter, returning: shelter > 0 && shelter < 1 && p > 0,
          current: currentBetween(a.waterId, b.waterId, mix),
          snowCover: startCover + (endCover - startCover) * ease(progress),
          windStrength: blend('windStrength'),
          temperature: blend('temperature') - Math.max(0, blend('temperature') + .5) * cold,
          waterTemperature: blend('waterTemperature'), humidity: blend('humidity'),
          afterRain: now.climate.afterRain && !weather.rain,
        }
      },
    }
  }
}
