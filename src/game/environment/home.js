import { seasons } from './seasons.js'
import { daylight, ease } from './time.js'
import { weatherAt } from './weather.js'

const year = Object.keys(seasons)
const hoursPerYear = year.length * 24
// 首页从春天早上八点开始，经过四个昼夜。时间点以春天凌晨四点为零。
const fronts = [
  [0, 'fog'], [1.8, 'rain'], [3.6, 'clear'], [8, 'rain'], [12, 'clear'], [18, 'cloudy'], [22, 'clear'],
  [24, 'clear'], [33, 'cloudy'], [35, 'storm'], [39, 'rain'], [42, 'clear'],
  [48, 'fog'], [52, 'clear'], [56, 'wind'], [61, 'clear'], [69, 'cloudy'],
  [72, 'clear'], [77, 'cloudy'], [80, 'snow'], [87, 'clear'], [94, 'fog'],
]

// 首页用固定时段让特写淡入淡出。对局仍由 natureLayers 在开局时独立抽取。
const highlights = [
  [3.3, 6.2, { skyEvent: 'rainbow', waterside: 'eaveDrips', life: 'butterfly' }],
  [7, 11.5, { waterside: 'petalEddy', life: 'swallow' }],
  [12, 14, { waterside: 'eaveDrips', life: 'koi' }],
  [18, 20.5, { skyEvent: 'moonHalo' }],
  [26, 30.5, { waterside: 'lotusDrops', life: 'dragonfly' }],
  [31, 32.8, { skyEvent: 'heatHaze', life: 'turtle' }],
  [33, 34.5, { skyEvent: 'distantStorm' }],
  [39, 42, { waterside: 'lotusDrops', life: 'frog' }],
  [42, 46, { skyEvent: 'meteorShower' }],
  [48, 51.5, { skyEvent: 'steamFog' }],
  [52, 55, { waterside: 'reedTufts', life: 'geese' }],
  [61, 63.5, { skyEvent: 'fieryClouds' }],
  [74, 76.5, { waterside: 'sunlitSnow', life: 'sparrow' }],
  [77, 79, { waterside: 'icicles' }],
  [80, 86, { waterside: 'bambooSnow' }],
  [89, 93.5, { waterside: 'shoreIce' }],
]
const moons = ['gibbous', 'new', 'full', 'half']

export function homeEnvironment(seconds) {
  const clock = (4 + seconds * 24 / 30) % hoursPerYear
  const index = Math.floor(clock / 24)
  const next = fronts.findIndex(([start]) => start > clock)
  const from = fronts[next < 0 ? fronts.length - 1 : next - 1][1]
  const [until, to] = next < 0 ? [hoursPerYear, fronts[0][1]] : fronts[next]
  const [start, end, detail] = highlights.find(([a, b]) => clock >= a && clock < b) ?? []
  const alpha = detail ? ease(Math.min(clock - start, end - clock) / .6) : 0
  // 只在白天切换不同夜晚的月相，避免换季时半空中的月亮跳变。
  const moonPhase = moons[Math.floor((clock + hoursPerYear - 6) / 24) % year.length]
  return {
    ...daylight((clock + 4) % 24),
    season: year[index], nextSeason: year[(index + 1) % year.length],
    seasonMix: ease((clock % 24 - 22) / 2),
    ...weatherAt(from, to, ease(1 - (until - clock) / 1.8)),
    moonPhase, fullMoon: moonPhase === 'full', waning: false,
    skyEvent: null, waterside: null, life: null, ...detail,
    detailAlpha: alpha, lifeAlpha: alpha,
  }
}
