import { ease } from './time.js'
import { growthRandom } from './phenology.js'
import { seasonLength } from './seasons.js'

// 先看实物能否出现（开花、结冰），再看光线、水气和风是否适合。
const morning = s => s.hour >= 5 && s.hour < 10.5
const fair = s => s.cloudCover < .7 && !s.night && !s.rain && !s.hail
const winter = s => s.season === 'winter'
const quietWater = s => s.waterId === 'lake' || s.waterId === 'stream'
const snowOnBank = s => winter(s) && (s.snowCover ?? 1) >= .15

function peachStage(progress, plantSeed) {
  let start = .16, end = .52
  if (plantSeed != null) {
    // 花期按整天切换，树冠、落花和时段内的水上花瓣共用同一段日期。
    const roll = growthRandom(plantSeed, 'peach')
    const days = seasonLength('spring')
    start = Math.floor(roll(13, 26)) / days
    end = Math.floor(roll(43, 54)) / days
  }
  return progress < start ? 'buds' : progress < end ? 'bloom' : 'green'
}

export function peachInBloom({ season, seasonProgress = .5, plantSeed }) {
  return season === 'spring' && peachStage(seasonProgress, plantSeed) === 'bloom'
}

// 日期、积雪厚度都只在物候改变时更新岸景。跨季叠画的下一张取新季之初。
export function bankStage(scene, season, night) {
  const p = season === scene.season ? scene.seasonProgress ?? .5 : 0
  if (season === 'winter') return (scene.snowCover ?? 1) >= .15 ? 'snow' : 'bare'
  if (season === 'spring') {
    // 两分钟快览借晨昏的叠画开花、展叶，早八点开场时正好盛放。
    if (scene.titleScreen && !scene.dayOfYear && scene.plantSeed == null) return !night ? 'bloom' : p < .5 ? 'buds' : 'green'
    return peachStage(p, scene.plantSeed)
  }
  if (season === 'autumn') {
    if (p >= .87) return 'bare'
    if (p >= .66) return 'sparse'
    if (p >= .4) return 'gold'
    if (p >= .2) return 'turning'
  }
  return 'green'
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
