import { edges } from './almanac.js'
import { duckPassage } from './boatPass.js'
import { riverFamily } from './fishing.js'
import { seedFor } from './random.js'
import { growingYear } from './seasons.js'
import { boatOptions } from './water.js'
import { ease, sunlit } from './time.js'
import { isSevereWeather } from './weather.js'
import { wildlife } from './wildlife.js'

const scenicGuests = [
  { id: 'kingfisher', visibility: sunlit,
    when: s => s.season !== 'winter' && partOfDay(s) === 1 && (s.weather === 'clear' || s.weather === 'cloudy') && !s.rain && calm(s) && s.waterId !== 'sea' },
  { id: 'magpie', visibility: sunlit,
    when: s => s.season !== 'summer' && partOfDay(s) === 1 && (s.weather === 'clear' || s.weather === 'cloudy' || s.weather === 'overcast' || s.weather === 'snow') && !s.rain },
  { id: 'otter', visibility: sunlit,
    when: s => s.season !== 'winter' && partOfDay(s) === 1 && s.rain < .6 && calm(s) && s.waterId !== 'sea' },
]

// 逐日观景在白天未排其他来客、渡船与浅滩白鹭的空档里，偶遇翠鸟、喜鹊或水獭。
function quietDayGuest(slots, daytime, crossing, hunt) {
  const day = slots[0]?.local
  if (!day) return null
  const roll = seedFor(day.dayIndex ^ 0x67756573, day.visualSeed ?? 0)
  if (roll % 2 !== 0) return null
  const free = s => !active(daytime, s.hour) && !active(crossing, s.hour) && !active(hunt, s.hour)
  for (let k = 0; k < scenicGuests.length; k++) {
    const life = scenicGuests[((roll >>> 2) + k) % scenicGuests.length]
    const allowed = s => free(s) && life.when(s)
    for (const [i, { local }] of slots.entries()) {
      if (!allowed(local)) continue
      const window = visit(slots, i, allowed, 4)
      if (!window) continue
      // 避开与其他窗口重合的边界段，保持完全错峰且至少停留四小时。
      let { start, end } = window
      for (const other of [daytime, crossing, hunt]) {
        if (!other || other.end <= start || other.start >= end) continue
        if (other.start <= start) start = other.end
        else if (other.end >= end) end = other.start
        else return null
      }
      if (end - start >= 4) return { start, end, life, changeLead: false }
    }
  }
  return null
}

// 按太阳时找到连续适合停留的时段。风暴有一段渐强和渐弱，提前留出避雨的时间。
function visit(slots, index, allowed, minHours) {
  let first = index, last = index
  while (first > 0 && allowed(slots[first - 1].local)) first--
  while (last + 1 < slots.length && allowed(slots[last + 1].local)) last++
  const gap = i => isSevereWeather(slots[i]?.local.weather) ? 1.15 : 0
  const start = edges[first] + gap(first - 1)
  const end = edges[last + 1] - gap(last + 1)
  if (end - start >= minHours) return { start, end }
}

const active = (window, hour) => window && hour >= window.start && hour < window.end
const progress = (window, hour) => (hour - window.start) / (window.end - window.start)
const fade = (p, edge) => ease(Math.min(p, 1 - p) / edge)
const partOfDay = s => s.hour < 6 ? 0 : s.hour < 18 ? 1 : 2
const calm = s => partOfDay(s) === 1 && s.windStrength < .55 && !s.snow &&
  s.fog < .7 && s.temperature > 0 && s.waterside !== 'shoreIce'

// 从当日种子决定是否开这班船。两边都得有至少六小时，整条船路也要能通行。
function summerFerry(slots, visitor) {
  const day = slots[0]?.local
  if (visitor?.life.id !== 'ducks' || day.season !== 'summer' || day.visualSeed % 2 !== 0) return
  const crossing = duckPassage(visitor.start, visitor.end)
  if (crossing.duckEnd - visitor.start < 6) return
  for (const [i, { local }] of slots.entries()) {
    if (edges[i + 1] <= crossing.start || edges[i] >= crossing.end) continue
    if (!boatOptions({ ...local, life: null }, {}).some(option => option.id)) return
  }
  return crossing
}

// 春渡要赶在钓客收线前驶过。留够六小时航程，尽量早两小时到岸。
function springFerry(slots, fishing, canPass) {
  const day = slots[0].local
  if (!fishing || day.season !== 'spring') return
  const family = riverFamily(growingYear(day.dayIndex))
  if (!family?.child && family?.year !== 20) return
  const open = s => active(fishing, s.hour) && canPass(s)
  for (const [i, { local }] of slots.entries()) {
    if (!open(local)) continue
    const window = visit(slots, i, open, 6)
    if (!window) continue
    const start = Math.max(fishing.start, window.start)
    const end = Math.min(window.end, fishing.end - 2)
    if (end - start >= 6) return { start, end }
  }
}

// 白鹭可以在天上的雁或岸边的麻雀旁觅食。原有的水面来客和渡船优先。
const egret = wildlife.find(v => v.id === 'egret')
function shallowWindow(slots, daytime, crossing) {
  if (daytime && !['geese', 'sparrow', 'butterfly', 'dragonfly'].includes(daytime.life.id)) return
  const allowed = s => s.hour >= 8.6 && s.hour < 15.7 && egret.when(s)
  for (const [i, { local }] of slots.entries()) {
    if (!allowed(local)) continue
    const window = visit(slots, i, allowed, 4)
    if (window && (!crossing || crossing.end <= window.start || crossing.start >= window.end)) return window
  }
}

// 每天只排一次。白天、入夜和黎明前各留一位主要来客。
export function dailyVisits(slots, dryDay = false) {
  const visitors = new Map()
  let fishing
  for (const [i, { local, picked }] of slots.entries()) {
    const life = picked.life
    const part = partOfDay(local)
    const previous = visitors.get(part)
    // 清晨只有短暂的好天气时，优先留给当天能待得更久的来客。
    if (life.id && (!previous || previous.end - previous.start < 6)) {
      const minHours = previous || life.id === 'ducks' ? 6 : 4
      const window = visit(slots, i, s => partOfDay(s) === part && life.when(s), minHours)
      if (window) visitors.set(part, { ...window, life, changeLead: life.id === 'geese' && local.windStrength > .5 })
    }
    if (!fishing && calm(local)) fishing = visit(slots, i, calm, 7)
  }
  // 来回走石阶需要时间，整趟出行共用一次预报。云间的太阳雨也要算进去。
  if (fishing) fishing.dry = slots.every(({ local }, i) =>
    edges[i + 1] <= fishing.start || edges[i] >= fishing.end || !local.rain)

  // 夏天偶有一趟船随鸭群过河。其余班次避开鸭群、白鹭和衔泥的燕子。
  const daytime = visitors.get(1)
  // 按整趟行程记住叶上的雨水，跨时段时不打断幼鸟接水的动作。
  const egretShower = daytime?.life.id === 'egret' && slots[0].local.season === 'summer' &&
    slots.some(({ local }, i) => local.rain && edges[i + 1] <= daytime.start && daytime.start - edges[i + 1] < 6)
  let crossing = summerFerry(slots, daytime)
  if (crossing) daytime.end = crossing.duckEnd
  const cast = [...visitors.values()]
  function canPass(scene) {
    const life = cast.find(v => active(v, scene.hour))?.life.id
    return boatOptions({ ...scene, life }, {}).some(option => option.id)
  }
  crossing ??= springFerry(slots, fishing, canPass)
  for (const [i, { picked, local }] of slots.entries()) {
    if (!crossing && picked.boat.id && canPass(local)) crossing = visit(slots, i, canPass, 6)
  }

  const hunt = dryDay && shallowWindow(slots, daytime, crossing)
  const extra = quietDayGuest(slots, daytime, crossing, hunt)
  if (extra) cast.push(extra)
  return (light, weather) => {
    const hour = light.solarHour
    const visitor = cast.find(v => active(v, hour))
    const lifeProgress = visitor ? progress(visitor, hour) : 0
    const boatProgress = active(crossing, hour) ? progress(crossing, hour) : 0
    const life = visitor?.life
    const lifeAlpha = fade(lifeProgress, life?.id === 'ducks' ? .07 : .16) *
      (1 - weather.shelter) * (life?.visibility?.(light) ?? 1)
    const boatAlpha = fade(boatProgress, .09) * (1 - weather.shelter)
    return {
      life: lifeAlpha ? life.id : null, lifeAlpha, lifeProgress, lifeAge: visitor ? hour - visitor.start : 0,
      lifeDuration: visitor ? visitor.end - visitor.start : 0, changeLead: visitor?.changeLead ?? false,
      egretShower: egretShower && visitor === daytime,
      shallowEgret: active(hunt, hour) && !weather.shelter ? progress(hunt, hour) : null,
      boat: boatAlpha ? 'sampan' : null, boatAlpha, boatProgress, boatAge: boatProgress ? hour - crossing.start : 0,
      boatDuration: boatProgress ? crossing.end - crossing.start : 0,
      duckCrossing: !!boatAlpha && crossing.duckEnd != null,
      fishingWindow: fishing,
    }
  }
}
