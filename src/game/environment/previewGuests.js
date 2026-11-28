import { seedFor } from './random.js'
import { egretVisit } from './riverLife.js'
import { daysPerYear, seasons } from './seasons.js'

// 只比较相邻年的候选，不从第一年回放。数值越大，这个时机越难替代。
function opportunities(seed, round, { summer, autumn }) {
  const egretShower = egretVisit({
    titleScreen: true, life: 'egret', season: 'summer', yearIndex: round,
    worldSeed: seed, worldDay: round * daysPerYear + seasons.summer.start - 1,
  }).child
  const drySummer = !egretShower && summer[1] === 'clear'
  const dryAutumn = autumn === 'cloudy'
  const low = drySummer || dryAutumn
  const rain = summer[2] === 'rain'
  return {
    egretShower, drySummer, dryAutumn,
    egret: egretShower ? 4 : low && !round ? 3 : low || summer[0] === 'rain' ? 2 : 1,
    sparrow: drySummer ? 2 : 1,
    geese: !round && dryAutumn ? 2 : 1,
    dragonfly: !egretShower && rain ? 1 : 0,
    frog: summer[0] === 'rain' ? 2 : rain ? 1 : 0,
    bat: rain ? 0 : drySummer ? 2 : 1,
  }
}

export function previewGuests(seed, round, previous, weather, next) {
  const now = opportunities(seed, round, weather)
  const before = round ? opportunities(seed, round - 1, previous) : null
  const after = opportunities(seed, round + 1, next)
  const odd = round % 2 === 1
  // 条件相同时分开轮值，避免所有来客都挤在同一年。龟背上的麻雀也占一次名额。
  function chosen(life, preferred) {
    const rank = now[life]
    const other = Math.max(before?.[life] ?? 0, after[life])
    return rank > other || (rank > 0 && rank === other && preferred)
  }
  const { morning, spring, summer } = weather
  const { egretShower, drySummer, dryAutumn } = now
  const egret = chosen('egret', !odd)
  const shallows = []
  if (egret && drySummer) shallows.push({ start: 33.2, end: 36.4 })
  else if (egret && dryAutumn && (summer[0] !== 'rain' || egretShower)) {
    shallows.push({ start: 55.6, end: 58.3 })
  }
  // 幼鹭先接水，秋天还能学捕鱼。普通白鹭只挑浅滩、夏午或春晨中的一个。
  const summerEgret = egretShower || (egret && summer[0] === 'rain')
  const springEgret = egret && !summerEgret && !shallows.length
  const flight = (seedFor(seed, 0) + round) % 2 ? 'butterfly' : 'swallow'
  const flyEarly = flight === 'butterfly' ? morning[1] === 'clear' : spring[0] !== 'rain'
  const early = springEgret ? 'egret' : flyEarly && flight
  // 白额连续两个春天等鱼，第一回被溅湿，第二回扑空。两边都留出空年。
  const year = round % 16
  const koi = year === 14 || (odd && year !== 15)
  const dragonfly = chosen('dragonfly', !odd)
  const summerKoi = koi && year < 13 && !dragonfly && !egretShower && summer[0] === 'hail'
  const noon = summerEgret ? 'egret' : drySummer ? 'turtle' : summerKoi ? 'koi' : dragonfly && 'dragonfly'
  return {
    egretShower, drySummer, dryAutumn, shallows,
    early, afternoon: early !== flight && flight, dusk: koi && !summerKoi && 'koi', noon,
    frog: chosen('frog', odd), bat: chosen('bat', !odd),
    geese: chosen('geese', odd), sparrow: !drySummer && chosen('sparrow', odd),
  }
}
