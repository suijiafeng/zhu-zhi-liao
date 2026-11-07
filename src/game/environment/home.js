import { seasons } from './seasons.js'
import { daylight, ease } from './time.js'
import { weatherAt } from './weather.js'

const year = Object.keys(seasons)
const hoursPerYear = year.length * 24
// 首页从春天早上八点开始，经过四个昼夜。时间点以春天凌晨四点为零。
const fronts = [
  [0, 'fog'], [3, 'clear'], [8, 'rain'], [12, 'clear'], [18, 'cloudy'], [22, 'clear'],
  [24, 'clear'], [33, 'cloudy'], [35, 'storm'], [39, 'rain'], [42, 'clear'],
  [48, 'fog'], [52, 'clear'], [56, 'wind'], [61, 'clear'], [69, 'cloudy'],
  [72, 'clear'], [77, 'cloudy'], [80, 'snow'], [87, 'clear'], [94, 'fog'],
]

export function homeEnvironment(seconds) {
  const clock = (4 + seconds * 24 / 30) % hoursPerYear
  const index = Math.floor(clock / 24)
  const next = fronts.findIndex(([start]) => start > clock)
  const from = fronts[next < 0 ? fronts.length - 1 : next - 1][1]
  const [until, to] = next < 0 ? [hoursPerYear, fronts[0][1]] : fronts[next]
  return {
    ...daylight((clock + 4) % 24),
    season: year[index], nextSeason: year[(index + 1) % year.length],
    seasonMix: ease((clock % 24 - 22) / 2),
    ...weatherAt(from, to, ease(1 - (until - clock) / 1.8)),
  }
}
