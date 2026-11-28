import { seedFor } from './random.js'
import { egretVisit } from './riverLife.js'
import { daysPerYear, seasons } from './seasons.js'

const span = 16 // 白额守码头的一代
const wash = year => year % span === 13 || year % span === 14
// 栗顶从落队到领游、黄绒带幼鸭、换位和回头等妈妈。第五年若遇夏渡还会再来。
const duckSeasons = [
  ['spring', 'summer', 'autumn'], [], ['summer'], ['spring', 'summer'], ['spring'], [],
]

function lesson(seed, year) {
  return egretVisit({
    titleScreen: true, life: 'egret', season: 'summer', yearIndex: year,
    worldSeed: seed, worldDay: year * daysPerYear + seasons.summer.start - 1,
  }).child
}

function candidates(seed, year, { morning, spring, summer, autumn }) {
  const egretShower = lesson(seed, year)
  const drySummer = !egretShower && summer[1] === 'clear'
  const dryAutumn = autumn === 'cloudy'
  const rain = summer[0] === 'rain'
  const cast = new Set()
  const slots = { drySummer, dryAutumn, egretShower, shallows: [], ducks: duckSeasons[year % 6] }
  const choices = []
  const neighbors = [-2, -1, 1, 2].map(d => year + d).filter(y => y >= 0)
  const reserveEgret = neighbors.some(y => lesson(seed, y))
  const firstHunt = !year && (drySummer || dryAutumn) && !reserveEgret

  // 跨代也给连续两春的锦鲤和带幼鸟的白鹭留位。首年保留衔泥和退水同框的片段。
  if (slots.ducks.length) cast.add('ducks')
  if (wash(year)) slots.dusk = 'koi'
  if (egretShower) slots.noon = 'egret'
  if (firstHunt) slots.hunt = 'egret'
  if (!year) {
    if (spring[0] === 'rain') slots.afternoon = 'swallow'
    if (dryAutumn) slots.autumn = 'geese'
    if (drySummer) {
      slots.noon = 'turtle'
      slots.bat = 'bat'
      cast.add('sparrow')
    }
  }
  for (const life of [slots.dusk, slots.noon, slots.hunt, slots.afternoon, slots.autumn, slots.bat]) {
    if (life) cast.add(life)
  }

  function offer(life, weight, ...places) {
    const draw = seedFor(seed ^ 0x9c37, year * 32 + choices.length) / 2 ** 32
    choices.push({ life, places, rank: weight + draw })
  }
  if (!reserveEgret && (rain || drySummer || dryAutumn)) offer('egret', rain ? .8 : .5, rain ? 'noon' : 'hunt')
  if (drySummer) offer('turtle', .7, 'noon')
  else offer('sparrow', .08, 'winter')
  if (rain || summer[2] === 'rain') offer('frog', .24, 'frog')
  if (summer[2] !== 'rain') offer('bat', .28, 'bat')
  offer('dragonfly', .2, 'noon')
  if (!neighbors.some(wash)) offer('koi', .1, summer[0] === 'hail' && 'noon', 'dusk')
  offer('swallow', spring[0] === 'rain' ? .22 : 0, 'afternoon', 'early')
  offer('butterfly', .04, morning[1] === 'clear' && 'early', 'afternoon')
  offer('geese', autumn === 'wind' ? .3 : 0, 'autumn')
  offer('magpie', .08, 'winter', 'early', 'autumn')
  offer('kingfisher', 0, 'afternoon', 'noon', 'autumn')
  offer('otter', 0, 'dusk', 'noon', 'autumn')
  return { cast, slots, choices, target: 4 + (seedFor(seed, year) % 3 === 0 ? 1 : 0) }
}

// 每次只给一轮补一位。前后两轮有人选就让位，隔三到五轮也优先挑更久没来的。
// 小龟驮着麻雀同来，水獭和翠鸟不能撞上秋日浅滩捕鱼。
function pick(plans, i) {
  const { cast, slots, choices } = plans[i]
  function distance(life) {
    for (let d = 1; d <= 5; d++) {
      if (plans[i - d]?.cast.has(life) || plans[i + d]?.cast.has(life)) return d
    }
    return 6
  }
  let best
  for (const { life, places, rank } of choices) {
    if (cast.has(life)) continue
    let gap = distance(life)
    if (life === 'turtle') gap = Math.min(gap, distance('sparrow'))
    if (gap < 3) continue
    // 隔三年也尽量避免同一组角色一起回来。
    const repeat = gap === 3 && [plans[i - 3], plans[i + 3]].some(p =>
      p?.cast.has(life) && [...cast].some(guest => p.cast.has(guest)))
    const score = rank + gap * .25 - (repeat ? .8 : 0)
    if (best && score <= best.score) continue
    const place = places.find(p => {
      if (!p || slots[p]) return false
      if (slots.drySummer || !slots.dryAutumn) return true
      if (p === 'hunt') return !['otter', 'kingfisher'].includes(slots.autumn)
      return p !== 'autumn' || !(slots.hunt || slots.egretShower) || !['otter', 'kingfisher'].includes(life)
    })
    if (place) best = { life, place, score }
  }
  if (!best) return
  cast.add(best.life)
  if (best.life === 'turtle') cast.add('sparrow')
  slots[best.place] = best.life
}

// 从两端往中间分配，避免相邻两代的交界处被抢光。
function fill(plans, from, until, max = 5) {
  for (let n = 1; n <= max; n++) {
    for (let k = 0; k < until - from; k++) {
      const i = k % 2 ? until - 1 - (k >> 1) : from + (k >> 1)
      if (plans[i].cast.size < Math.min(n, plans[i].target)) pick(plans, i)
    }
  }
}

// 先独立排好每代的头两年，再填中间年份。收尾时能避开下一代开头，
// 跳到任意年份也只算一代，不依赖缓存或观看顺序。
let cached
export function previewGuests(seed, round, weatherAt) {
  const start = Math.floor(round / span) * span
  if (cached?.seed !== seed || cached.start !== start) {
    const plan = i => candidates(seed, start + i, weatherAt(start + i))
    const plans = Array.from({ length: span + 2 }, (_, i) => plan(i))
    fill(plans.slice(0, 2), 0, 2, start === 0 ? 4 : 3)
    fill(plans.slice(span), 0, 2, 3)
    fill(plans, 2, span, 3)
    // 偶尔相邻几年的天气都只适合少数来客，先给最缺人的那年排一次。
    const sparse = plans.findIndex(p => p.cast.size < 3)
    if (sparse >= 2 && sparse < span) {
      for (let i = 2; i < span; i++) plans[i] = plan(i)
      fill(plans, sparse, sparse + 1, 3)
    }
    fill(plans, 2, span)
    const years = plans.map(({ slots }) => {
      if (slots.hunt && slots.drySummer) slots.shallows.push({ start: 33.2, end: 36.4 })
      else if ((slots.hunt || slots.egretShower) && slots.dryAutumn) slots.shallows.push({ start: 55.6, end: 58.3 })
      return slots
    })
    cached = { seed, start, years }
  }
  return cached.years[round - start]
}
