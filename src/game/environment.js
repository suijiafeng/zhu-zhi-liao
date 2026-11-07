import { clamp, visualRand } from './utils.js'
import { seasons } from './environment/seasons.js'
import { periods, daylight } from './environment/time.js'
import { weatherAt, weatherTypes } from './environment/weather.js'
import { waterOptions } from './environment/water.js'
import { sceneRules } from './environment/rules.js'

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
function chooseScene(id, previous, seed) {
  let choices = themed[id]?.length ? themed[id] : ordinary
  if (previous) {
    for (const field of ['season', 'period', 'weather']) {
      const fresh = choices.filter(option => option[field] !== previous[field])
      if (fresh.length) choices = fresh
    }
  }
  let roll = visualRand(seed, 0, choices.reduce((sum, option) => sum + option.weight, 0))
  for (const option of choices) {
    roll -= option.weight
    if (roll < 0) return option
  }
  return choices.at(-1)
}

export function roundEnvironment(mod, previous) {
  // 风景沿用独立随机序列，切换模式或重开也不会占用玩法随机数。
  const seed = { visualSeed: previous?.visualSeed ?? firstSeed }
  const { season, period, weather } = chooseScene(mod.id, previous, seed)
  const sky = weatherAt(weather)
  const water = waterOptions(mod.id, weather)
  const time = daylight(periods[period].hour)
  return {
    ...time, ...sky, season, period, nextSeason: season, seasonMix: 0,
    waterId: water[Math.floor(visualRand(seed, 0, water.length))],
    windStrength: clamp(sky.windStrength * visualRand(seed, .75, 1.25), 0, 1),
    birds: Math.floor(visualRand(seed, 2, 6)),
    fullMoon: time.night && (mod.moon || visualRand(seed, 0, 1) < .3),
    visualSeed: seed.visualSeed,
  }
}
