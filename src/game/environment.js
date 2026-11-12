import { visualRand } from './utils.js'
import { seasons } from './environment/seasons.js'
import { periods, daylight } from './environment/time.js'
import { weatherAt, weatherTypes } from './environment/weather.js'
import { waterOptions } from './environment/water.js'
import { sceneRules } from './environment/rules.js'
import { pickWeighted, withNature } from './environment/nature.js'

export function describeEnvironment({ season, period, weather }) {
  return [seasons[season].name, periods[period].name, weatherTypes[weather].name].join(' · ')
}

// 先排除不合时令的天气，再根据彩头筛选。每项只需在自己的配置里定义。
function combinations({ seasons: allowedSeasons, periods: allowedPeriods, weather: allowedWeather } = {}) {
  const choices = []
  for (const season of allowedSeasons ?? Object.keys(seasons)) {
    for (const [weather, weight] of Object.entries(seasons[season].weights)) {
      if (allowedWeather && !allowedWeather.includes(weather)) continue
      const hours = weatherTypes[weather].periods
      for (const period of allowedPeriods ?? Object.keys(periods)) {
        if (hours && !hours.includes(period)) continue
        choices.push({ season, period, weather, weight })
      }
    }
  }
  return choices
}

const ordinary = combinations()
const themed = Object.fromEntries(Object.entries(sceneRules).map(([id, rule]) => [id, combinations(rule)]))
const firstSeed = Date.now() >>> 0

// 约束允许时优先换季，再换时段和天气。抽取次数有上限，不靠反复重抽避重。
export function sceneOptions(id, previous) {
  let choices = themed[id]?.length ? themed[id] : ordinary
  if (previous) {
    for (const field of ['season', 'period', 'weather']) {
      const fresh = choices.filter(option => option[field] !== previous[field])
      if (fresh.length) choices = fresh
    }
  }
  return choices
}

export function baseEnvironment({ season, period, weather }, waterId) {
  return {
    ...daylight(periods[period].hour), ...weatherAt(weather), season, period, waterId,
    nextSeason: season, seasonMix: 0,
  }
}

export function roundEnvironment(mod, previous) {
  // 风景沿用独立随机序列，切换模式或重开也不会占用玩法随机数。
  const seed = { visualSeed: previous?.visualSeed ?? firstSeed }
  const choice = pickWeighted(sceneOptions(mod.id, previous), seed)
  const water = waterOptions(mod.id, choice.weather)
  const waterId = water[Math.floor(visualRand(seed, 0, water.length))]
  return withNature({
    ...baseEnvironment(choice, waterId),
    // 季内进度只决定草木长势，不推进下一局的随机序列。
    seasonProgress: visualRand({ visualSeed: seed.visualSeed ^ 0x458dac }, 0, 1),
    birds: Math.floor(visualRand(seed, 2, 6)),
    visualSeed: seed.visualSeed,
  }, mod)
}
