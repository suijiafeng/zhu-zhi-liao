import { ease } from './time.js'

// 数值表示同一季节内各种天气的相对机会。没有列出的天气不会抽到。
export const seasons = {
  spring: { start: 60, name: '春', weights: { clear: 5, cloudy: 4, overcast: 2, wind: 2, fog: 5, rain: 5, storm: 1, hail: .6 } },
  summer: { start: 152, name: '夏', weights: { clear: 6, cloudy: 4, overcast: 2, wind: 2, fog: 2, rain: 3, storm: 4, thunderstorm: 3, hail: 1 } },
  autumn: { start: 244, name: '秋', weights: { clear: 7, cloudy: 3, overcast: 2, wind: 5, fog: 5, rain: 2, storm: 1 } },
  winter: { start: 335, name: '冬', weights: { clear: 5, cloudy: 2, overcast: 2, wind: 2, fog: 3, snow: 7, blizzard: 2 } },
}

export const seasonOrder = Object.keys(seasons)

// 平年的第几天，从 1 开始。十二月和一月使用同一段冬季进度。
export const daysPerYear = 365
export const previewSeconds = 30
export const nextSeason = season => seasonOrder[(seasonOrder.indexOf(season) + 1) % seasonOrder.length]

export function seasonLength(season) {
  const days = seasons[nextSeason(season)].start - seasons[season].start
  return days > 0 ? days : days + daysPerYear
}

export function seasonForDay(day) {
  return seasonOrder.findLast(key => day >= seasons[key].start) ?? seasonOrder.at(-1)
}

export function seasonAt(day, hour) {
  const season = seasonForDay(day)
  const days = seasonLength(season)
  const elapsed = (day - seasons[season].start + daysPerYear) % daysPerYear + hour / 24
  return {
    season, nextSeason: nextSeason(season), seasonProgress: elapsed / days,
    // 在季末最后两小时交接，此时两张岸景都是夜色。
    seasonMix: ease(1 - (days - elapsed) * 12),
  }
}
