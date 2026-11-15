import { ease } from './time.js'
import { growthRandom } from './phenology.js'
import { seasonLength } from './seasons.js'

// 先看实物能否出现（开花、结冰），再看光线、水气和风是否适合。
const morning = s => s.hour >= 5 && s.hour < 10.5
const fair = s => s.cloudCover < .7 && !s.night && !s.rain && !s.hail
const winter = s => s.season === 'winter'
const quietWater = s => s.waterId === 'lake' || s.waterId === 'stream'
const snowOnBank = s => winter(s) && (s.snowCover ?? 1) >= .15

function peachDates(plantSeed) {
  let start = .16, end = .52
  if (plantSeed != null) {
    // 花期按整天切换，树冠、落花和时段内的水上花瓣共用同一段日期。
    const roll = growthRandom(plantSeed, 'peach')
    const days = seasonLength('spring')
    start = Math.floor(roll(13, 26)) / days
    end = Math.floor(roll(43, 54)) / days
  }
  return [start, end]
}

export function peachInBloom({ season, seasonProgress = .5, plantSeed }) {
  if (season !== 'spring') return false
  const [start, end] = peachDates(plantSeed)
  return seasonProgress >= start && seasonProgress < end
}

const autumnStages = [[.2, 'turning'], [.4, 'gold'], [.66, 'sparse'], [.87, 'bare']]

// 在物候日期前后各留约两天。用日期算权重，切换观看速度和重开页面都能接着看。
export function bankStages(scene, season) {
  if (season === 'winter') {
    const snow = ease(((scene.snowCover ?? 1) - .03) / .24)
    return [['bare', 1 - snow], ['snow', snow]]
  }
  if (season === 'summer') return [['green', 1]]
  const spring = season === 'spring'
  const p = season === scene.season ? scene.seasonProgress ?? .5 : 0
  let stage = spring ? 'buds' : 'green'
  let stages = autumnStages
  if (spring) {
    const [start, end] = peachDates(scene.plantSeed)
    stages = [[start, 'bloom'], [end, 'green']]
  }
  const span = 2 / seasonLength(season)
  for (const [date, next] of stages) {
    if (p <= date - span) break
    if (p < date + span) {
      const mix = ease(.5 + (p - date) / (2 * span))
      return [[stage, 1 - mix], [next, mix]]
    }
    stage = next
  }
  return [[stage, 1]]
}

// 每片枫叶按自己的顺序变红、离枝。最后一批落叶在冬天来前漂走。
export function mapleGrowth(progress) {
  return {
    red: ease(progress / .39),
    shed: ease((progress - .48) / .49),
    falling: ease((progress - .17) / .29) * (1 - ease((progress - .82) / .18)),
  }
}

export const vegetation = [
  { id: 'willowFluff', name: '柳絮纷飞', weight: 3,
    when: s => s.season === 'spring' && (s.seasonProgress ?? .5) > .3 && fair(s) && !s.afterRain && s.humidity < .85 },
  { id: 'petalEddy', name: '桃花流水', weight: 4,
    when: s => peachInBloom(s) && s.windStrength < .55 && s.waterId !== 'sea' },
  { id: 'lotusDrops', name: '荷叶滚珠', weight: 5,
    when: s => s.season === 'summer' && s.windStrength < .6 && s.waterId !== 'sea' && (s.afterRain || s.rain > 0 || morning(s) && s.humidity > .75) },
  { id: 'reedTufts', name: '芦苇飞絮', weight: 4,
    when: s => s.season === 'autumn' && fair(s) && s.windStrength > .1 && !s.afterRain },
  { id: 'bambooSnow', name: '竹枝落雪', weight: 4,
    when: s => snowOnBank(s) && (s.snow > 0 || s.windStrength > .45) },
  { id: 'icicles', name: '檐冰消融', weight: 3,
    when: s => snowOnBank(s) && !s.night && !s.snow && s.temperature >= 0 && s.temperature <= 5 },
  { id: 'shoreIce', name: '河岸薄冰', weight: 4,
    when: s => winter(s) && s.temperature < -1 && quietWater(s) && s.windStrength < .4 },
  { id: 'sunlitSnow', name: '雪后初晴', weight: 4,
    when: s => snowOnBank(s) && s.weather === 'clear' && !s.night },
  { id: 'rime', name: '雾凇', weight: 5,
    when: s => winter(s) && s.temperature < 0 && s.humidity >= .82 && s.windStrength < .35 },
  { id: 'dew', name: '晨露', weight: 3,
    when: s => morning(s) && fair(s) && s.humidity >= .74 && s.temperature > 2 && s.windStrength < .35 && !winter(s) },
  { id: 'eaveDrips', name: '雨后檐滴', weight: 3,
    when: s => s.afterRain && !winter(s) && s.rain < .15 },
]
