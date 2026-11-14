import { seasonOrder, previewSeconds, previewClock, nextSeason, dayAtPreview } from './seasons.js'
import { daylight, ease } from './time.js'
import { isSevereWeather, weatherAt } from './weather.js'
import { currentBetween } from './water.js'
import { previewFor } from './preview.js'

const hoursPerYear = seasonOrder.length * 24
const hoursPerSecond = 24 / previewSeconds
// 春天下午出船，秋天风歇后赶一趟晚渡。船行时间独立于天象和来客。
const crossings = [[11.25, 16.55], [58.3, 63.7]]
let preview

export function homeEnvironment(seconds, seed = 0) {
  const { round, clock } = previewClock(seconds)
  if (preview?.round !== round || preview.seed !== seed) preview = { seed, round, ...previewFor(seed, round) }
  const { fronts, highlights, moons, plantSeed, snowy } = preview
  const index = Math.floor(clock / 24)
  const next = fronts.findIndex(([start]) => start > clock)
  const current = next < 0 ? fronts.length - 1 : next - 1
  const [since, from, water] = fronts[current]
  const [until, to, nextWater] = next < 0 ? [hoursPerYear, fronts[0][1], fronts[0][2]] : fronts[next]
  const mix = ease(1 - (until - clock) / 1.8)
  const weather = weatherAt(from, to, mix)
  // 风暴抵达前离岸，连续风暴之间不折返。雨势减弱后再等片刻，沿原路回码头。
  const severe = isSevereWeather(from)
  const returning = !severe && isSevereWeather(fronts[current - 1]?.[1]) && clock - since < 2
  if (severe) weather.shelter = 1
  else if (returning) weather.shelter = 1 - ease((clock - since - .5) / 1.5)
  else if (isSevereWeather(to)) weather.shelter = ease((clock - until + 2.1) / 1.2)
  const [start, end, detail] = highlights.find(([a, b]) => clock >= a && clock < b) ?? []
  const alpha = detail ? ease(Math.min(clock - start, end - clock) / .6) : 0
  // 只在白天切换不同夜晚的月相，避免换季时半空中的月亮跳变。
  const moonPhase = moons[1 + Math.floor((clock - 6) / 24)]
  const crossing = crossings.find(([a, b]) => clock >= a && clock < b)
  return {
    ...daylight((clock + 4) % 24),
    worldDay: dayAtPreview(seconds), worldSeed: seed, yearIndex: round,
    fishingWindow: preview.fishing[index],
    season: seasonOrder[index], nextSeason: nextSeason(seasonOrder[index]),
    seasonProgress: clock % 24 / 24,
    seasonMix: ease((clock % 24 - 22) / 2),
    ...weather, weatherTick: seconds * 60, returning, plantSeed, snowCover: snowy ? undefined : 0,
    waterId: mix < .5 ? water : nextWater, current: currentBetween(water, nextWater, mix),
    moonPhase, fullMoon: moonPhase === 'full',
    boat: crossing ? 'sampan' : null,
    boatAlpha: crossing ? ease(Math.min(clock - crossing[0], crossing[1] - clock) / .65) : 0,
    boatAge: crossing ? (clock - crossing[0]) / hoursPerSecond : 0,
    boatProgress: crossing ? (clock - crossing[0]) / (crossing[1] - crossing[0]) : 0,
    skyEvent: null, waterside: null, life: null, changeLead: false, ...detail,
    detailAlpha: alpha, lifeAlpha: detail?.life === 'ducks' ? ease(Math.min(clock - start, end - clock) / .33) : alpha,
    lifeAge: detail?.life ? (clock - start) / hoursPerSecond : 0,
    lifeDuration: detail?.life ? (end - start) / hoursPerSecond : 0,
    lifeProgress: detail?.life ? (clock - start) / (end - start) : 0,
    skyAge: detail?.skyEvent ? (clock - start) / hoursPerSecond : 0,
    skyProgress: detail?.skyEvent ? (clock - start) / (end - start) : undefined,
  }
}
