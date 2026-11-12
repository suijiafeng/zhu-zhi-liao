import { seasons } from './seasons.js'
import { daylight, ease } from './time.js'
import { isSevereWeather, weatherAt } from './weather.js'

const year = Object.keys(seasons)
const hoursPerYear = year.length * 24
const hoursPerSecond = 24 / 30
// 首页从春天早上八点开始，经过四个昼夜。时间点以春天凌晨四点为零。
const fronts = [
  [0, 'fog'], [1.8, 'rain'], [3.6, 'clear'], [8, 'rain'], [12, 'clear'], [18, 'cloudy'], [22, 'clear'],
  [24, 'clear'], [33, 'cloudy'], [35, 'storm'], [37.5, 'thunderstorm'], [40, 'rain'], [43, 'clear'],
  [48, 'fog'], [52, 'clear'], [56, 'wind'], [61, 'clear'], [69, 'cloudy'],
  [72, 'clear'], [77, 'cloudy'], [80, 'snow'], [83, 'blizzard'], [85, 'snow'], [87, 'clear'], [94, 'fog'],
]

// 首页用固定时段让特写淡入淡出。对局仍由 natureLayers 在开局时独立抽取。
const highlights = [
  [3.3, 6.2, { skyEvent: 'rainbow', waterside: 'eaveDrips', life: 'butterfly' }],
  [6.2, 9.2, { waterside: 'petalEddy', life: 'ducks' }],
  [9.2, 11.8, { waterside: 'petalEddy', life: 'swallow' }],
  [12, 14, { waterside: 'eaveDrips', life: 'koi' }],
  [18, 20.5, { skyEvent: 'moonHalo' }],
  [26, 28.4, { waterside: 'lotusDrops', life: 'ducks' }],
  [28.4, 30.8, { waterside: 'lotusDrops', life: 'dragonfly' }],
  [31, 32.8, { skyEvent: 'heatHaze', life: 'turtle' }],
  [33, 34.5, { skyEvent: 'distantStorm' }],
  [40, 43, { waterside: 'lotusDrops', life: 'frog' }],
  [43, 46, { skyEvent: 'meteorShower' }],
  [48, 51.5, { skyEvent: 'steamFog' }],
  [52, 55, { waterside: 'reedTufts', life: 'geese' }],
  [60.3, 63.5, { skyEvent: 'fieryClouds' }],
  [74, 76.5, { waterside: 'sunlitSnow', life: 'sparrow' }],
  [77, 79, { waterside: 'icicles' }],
  [80, 86, { waterside: 'bambooSnow' }],
  [89, 93.5, { waterside: 'shoreIce' }],
]
const moons = ['gibbous', 'new', 'full', 'half']

export function homeEnvironment(seconds) {
  const clock = (4 + seconds * hoursPerSecond) % hoursPerYear
  const index = Math.floor(clock / 24)
  const next = fronts.findIndex(([start]) => start > clock)
  const current = next < 0 ? fronts.length - 1 : next - 1
  const [since, from] = fronts[current]
  const [until, to] = next < 0 ? [hoursPerYear, fronts[0][1]] : fronts[next]
  const weather = weatherAt(from, to, ease(1 - (until - clock) / 1.8))
  // 风暴抵达前离岸，连续风暴之间不折返。雨势减弱后再等片刻，沿原路回码头。
  const severe = isSevereWeather(from)
  const returning = !severe && isSevereWeather(fronts[current - 1]?.[1]) && clock - since < 2
  if (severe) weather.shelter = 1
  else if (returning) weather.shelter = 1 - ease((clock - since - .5) / 1.5)
  else if (isSevereWeather(to)) weather.shelter = ease((clock - until + 2.1) / 1.2)
  const [start, end, detail] = highlights.find(([a, b]) => clock >= a && clock < b) ?? []
  const alpha = detail ? ease(Math.min(clock - start, end - clock) / .6) : 0
  // 只在白天切换不同夜晚的月相，避免换季时半空中的月亮跳变。
  const moonPhase = moons[Math.floor((clock + hoursPerYear - 6) / 24) % year.length]
  return {
    ...daylight((clock + 4) % 24),
    season: year[index], nextSeason: year[(index + 1) % year.length],
    seasonMix: ease((clock % 24 - 22) / 2),
    ...weather, returning,
    moonPhase, fullMoon: moonPhase === 'full', waning: false,
    skyEvent: null, waterside: null, life: null, ...detail,
    detailAlpha: alpha, lifeAlpha: alpha,
    lifeAge: detail?.life ? (clock - start) / hoursPerSecond : 0,
  }
}
