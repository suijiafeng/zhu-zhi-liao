import { ROUND_TIME } from './constants.js'
import { clamp } from './utils.js'

const seasons = ['spring', 'summer', 'autumn', 'winter']
const hoursPerYear = seasons.length * 24
const seasonNames = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }
const weatherNames = { clear: '晴', cloudy: '多云', wind: '起风', rain: '细雨', storm: '骤雨', fog: '有雾', snow: '飘雪' }
const periods = [
  [4, '凌晨'], [6, '拂晓'], [9, '清晨'], [11, '上午'], [13, '正午'],
  [16, '午后'], [18, '黄昏'], [20, '入夜'], [22, '夜晚'], [24, '深夜'],
]

export function describeEnvironment({ season, hour, weather }) {
  const [, period] = periods.find(([end]) => hour < end)
  return [seasonNames[season], period, weatherNames[weather]].join(' · ')
}

// 春天凌晨四点为起点。彩头只决定在哪段风景中开场，季节轮转不改本局规则。
const openings = {
  dawn: 1.5, dusk: 1.5, 'z-rooster': 2, newyear: 3, plum: 8.5,
  sun: 31.5, thunder: 35, lightning: 35, rain: 39, sea: 40,
  night: 42, 'z-dragon': 42, fog: 50, autumn: 53, wind: 56, moon: 65, star: 92,
}

// 顺序为云量、降雨、降雪、雾气和风力。每一季用不同的天气过程。
const weather = {
  clear:  [.06, 0, 0, 0, .12],
  cloudy: [.58, 0, 0, 0, .25],
  wind:   [.25, 0, 0, 0, .96],
  rain:   [.82, .62, 0, .18, .48],
  storm:  [1, 1, 0, .2, .84],
  fog:    [.48, 0, 0, 1, .04],
  snow:   [.74, 0, 1, .24, .26],
}

const fronts = [
  [0, 'fog'], [3, 'clear'], [8, 'rain'], [12, 'clear'], [18, 'cloudy'], [22, 'clear'],
  [24, 'clear'], [33, 'cloudy'], [35, 'storm'], [39, 'rain'], [42, 'clear'],
  [48, 'fog'], [52, 'clear'], [56, 'wind'], [61, 'clear'], [69, 'cloudy'],
  [72, 'clear'], [77, 'cloudy'], [80, 'snow'], [87, 'clear'], [94, 'fog'],
]

function ease(n) {
  const p = clamp(n, 0, 1)
  return p * p * (3 - 2 * p)
}

export function environmentAt(seconds, mode, mod) {
  const day = mode === 'classic' ? ROUND_TIME / seasons.length : 30
  const clock = ((openings[mod?.id] ?? 4) + seconds * 24 / day) % hoursPerYear
  const index = Math.floor(clock / 24)
  const hour = (clock + 4) % 24
  const darkness = ease((Math.abs(hour - 12) - 4) / 4)
  // 换季和天气在到达下一个时间点之前渐变，跨年时仍然连续。
  const next = fronts.findIndex(([start]) => start > clock)
  const from = fronts[next < 0 ? fronts.length - 1 : next - 1][1]
  const [until, to] = next < 0 ? [hoursPerYear, fronts[0][1]] : fronts[next]
  const mix = ease(1 - (until - clock) / 1.8)
  const blend = i => weather[from][i] * (1 - mix) + weather[to][i] * mix
  return {
    hour, darkness, night: darkness >= .5,
    season: seasons[index], nextSeason: seasons[(index + 1) % seasons.length],
    seasonMix: ease((clock % 24 - 22) / 2),
    weather: mix < .5 ? from : to,
    cloudCover: blend(0), rain: blend(1), snow: blend(2), fog: blend(3), windStrength: blend(4),
  }
}
