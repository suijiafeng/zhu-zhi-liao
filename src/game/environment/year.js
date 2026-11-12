import { homeEnvironment } from './home.js'
import { createWeather } from './annualWeather.js'
import { seasons, seasonAt, seasonLength, daysPerYear } from './seasons.js'
import { sunlight, windowAt } from './almanac.js'
import { moonOnNight, moonOptions } from './astronomy.js'
import { pickDetails } from './nature.js'
import { windAt } from './wind.js'

// 月相随连续夜数推移。白天、厚云时没有可见月相，未升起的月亮也不照亮河面。
export function scenicMoon(scene, lunarPhase) {
  const visible = moonOptions(scene, {})
  return visible.includes(lunarPhase) ? lunarPhase : null
}

// 一秒走一小时。把时段中心的条件用于抽取，时段内天光和水波仍然连续变化。
export function createYear(startSeconds, seed = 0) {
  const start = homeEnvironment(startSeconds, seed)
  const date = seasons[start.season].start + Math.floor(start.seasonProgress * seasonLength(start.season))
  const origin = (date - 1) * 24 + start.hour
  const forecast = createWeather(seed)
  let lastSlot, window, details, moonPhase
  return seconds => {
    const hours = origin + (seconds - startSeconds)
    const dayIndex = Math.floor(hours / 24)
    const day = 1 + dayIndex % daysPerYear
    const hour = hours % 24
    const light = sunlight(day, hour)
    const { slot, progress, age, duration } = windowAt(dayIndex, light.solarHour)
    const season = seasonAt(day, hour)
    const moon = moonOnNight(Math.floor((hours + 12) / 24))
    if (slot !== lastSlot) {
      window = forecast(slot)
      const { sample } = window
      const scene = { ...season, ...sample, night: sample.hour < 6 || sample.hour >= 18 }
      moonPhase = scenicMoon(scene, moon.moonPhase)
      details = pickDetails({ ...scene, moonPhase, fullMoon: moonPhase === 'full' })
      lastSlot = slot
    }
    const weather = window.at(progress)
    const { period, plantSeed, waterId } = window.sample
    return {
      ...season, ...light, ...weather, dayOfYear: day, dayIndex, period, plantSeed, waterId,
      lunarPhase: moon.moonPhase, moonOrbit: moon.moonOrbit, moonPhase, fullMoon: moon.fullMoon,
      windSeed: seed, windDirection: windAt(dayIndex, hour, seed),
      ...details(light, weather, age, duration),
    }
  }
}
