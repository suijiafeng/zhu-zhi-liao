import { createWeather } from './annualWeather.js'
import { dayAtPreview, seasonAt, daysPerYear, growingYear } from './seasons.js'
import { sunlight, windowAt, slotsPerDay } from './almanac.js'
import { moonOnNight, moonOptions } from './astronomy.js'
import { pickDetails } from './nature.js'
import { windAt } from './wind.js'
import { ease } from './time.js'
import { dailyVisits } from './visits.js'

// 月相随连续夜数推移。白天、厚云时没有可见月相，未升起的月亮也不照亮河面。
export function scenicMoon(scene, lunarPhase) {
  const visible = moonOptions(scene, {})
  return visible.includes(lunarPhase) ? lunarPhase : null
}

function planDay(dayIndex, forecast) {
  const slots = Array.from({ length: slotsPerDay }, (_, i) => {
    const conditions = forecast(dayIndex * slotsPerDay + i)
    const { sample } = conditions
    const { day, hour } = sample
    const scene = { ...seasonAt(day, hour), ...sample, night: hour < 6 || hour >= 18 }
    const moon = moonOnNight(dayIndex + (hour >= 12 ? 1 : 0))
    const moonPhase = scenicMoon(scene, moon.moonPhase)
    const details = pickDetails({ ...scene, moonPhase, fullMoon: moonPhase === 'full' })
    return { conditions, moonPhase, ...details }
  })
  // 以前半天的降水和午间气温定浅滩水位，不随当前来客或一朵过云改变。
  const dryDay = slots.every(({ local: s }) => s.hour >= 16 || !(s.rain || s.hail || s.snow)) &&
    slots.some(({ local: s }) => s.period === 'noon' && s.temperature >= 16 && s.weather === 'clear')
  return { dayIndex, slots, dryDay, visits: dailyVisits(slots, dryDay) }
}

// 一秒走一小时。按当天的天气排好来客，时段内天光和水波仍然连续变化。
export function createYear(startSeconds, seed = 0) {
  // 快览一天内的天光代表整季。逐日展开时，以同一份存档的日期和小数时刻为准。
  const origin = dayAtPreview(startSeconds) * 24
  const forecast = createWeather(seed)
  let plan
  return seconds => {
    const hours = origin + (seconds - startSeconds)
    const dayIndex = Math.floor(hours / 24)
    const day = 1 + dayIndex % daysPerYear
    const hour = hours % 24
    const light = sunlight(day, hour)
    const { slot, progress, age, duration } = windowAt(dayIndex, light.solarHour)
    const moon = moonOnNight(Math.floor((hours + 12) / 24))
    if (plan?.dayIndex !== dayIndex) plan = planDay(dayIndex, forecast)
    const { conditions, moonPhase, picked } = plan.slots[slot % slotsPerDay]
    const weather = conditions.at(progress)
    const { period, plantSeed, waterId } = conditions.sample
    const detailAlpha = ease(Math.min(age, duration - age) / (duration * .23))
    const skyAlpha = detailAlpha * (picked.skyEvent.visibility?.(light) ?? 1)
    return {
      ...seasonAt(day, hour), ...light, ...weather, dayOfYear: day, dayIndex, period, plantSeed, waterId, dryDay: plan.dryDay,
      worldDay: hours / 24, worldSeed: seed, yearIndex: growingYear(dayIndex),
      lunarPhase: moon.moonPhase, moonOrbit: moon.moonOrbit, moonPhase, fullMoon: moon.fullMoon,
      // 按本次雷暴的进度闪电，避免短时段错过全局八秒一轮的闪电。
      weatherTick: slot * 480 + 120 + (progress - .5) * 152,
      windSeed: seed, windDirection: windAt(dayIndex, hour, seed),
      skyEvent: picked.skyEvent.id, waterside: picked.waterside.id, detailAlpha, skyAlpha,
      skyAge: age, skyProgress: progress,
      rain: Math.max(weather.rain, (picked.skyEvent.effects?.rain ?? 0) * skyAlpha),
      ...plan.visits(light, weather),
    }
  }
}
