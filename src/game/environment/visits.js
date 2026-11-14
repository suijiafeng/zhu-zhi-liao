import { edges } from './almanac.js'
import { boatOptions } from './water.js'
import { ease } from './time.js'
import { isSevereWeather } from './weather.js'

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

// 每天只排一次。白天、入夜和黎明前各留一位来客，天气和岸边细节仍按十个时段变化。
export function dailyVisits(slots) {
  const visitors = new Map()
  let fishing, crossing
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

  // 先让鸭群、白鹭和衔泥的燕子过河。用实际停留的来客检查船路。
  const cast = [...visitors.values()]
  function canPass(scene) {
    const life = cast.find(v => active(v, scene.hour))?.life.id
    return boatOptions({ ...scene, life }, {}).some(option => option.id)
  }
  for (const [i, { picked, local }] of slots.entries()) {
    if (!crossing && picked.boat.id && canPass(local)) crossing = visit(slots, i, canPass, 6)
  }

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
      boat: boatAlpha ? 'sampan' : null, boatAlpha, boatProgress, boatAge: boatProgress ? hour - crossing.start : 0,
      fishingWindow: fishing,
    }
  }
}
