import { peachStorm } from './peachStorm.js'
import { daysPerYear, growingYear, previewAtDay, previewSeconds, seasons } from './seasons.js'
import { daylight, ease } from './time.js'
import { createYear } from './year.js'

// 取夏末真正放晴的一段白天。按这个日子的天气排一次，离线回来无需重演暴雨。
const windows = new Map()
function calmDay(day, seed) {
  const start = previewAtDay(day)
  const year = createYear(start, seed)
  const at = when => year(start + (when - day) * 24)
  const summer = growingYear(day) * daysPerYear + seasons.autumn.start - 1
  let best = { start: day, duration: 0 }
  // 快览中夏夜雨停到秋雾起来之间，以这个晴日为第二个清晨。
  for (let i = 0; i <= 16; i++) {
    const date = summer - 12 + (i % 2 ? -(i + 1) / 2 : i / 2)
    let since = 6.5
    for (let h = 6.5; h <= 18; h += .25) {
      const s = at(date + h / 24)
      if (s.rain || s.hail || s.shelter || s.windStrength > .65 || s.fog > .64) {
        since = h + .25
        continue
      }
      const duration = Math.min(10.6, h - since)
      if (duration > best.duration) best = { date, start: date + since / 24, duration }
      if (duration === 10.6) return best
    }
    if (best.duration >= 9) break
  }
  return best
}

function planFor(day, seed) {
  const key = seed + '/' + day
  if (!windows.has(key)) {
    if (windows.size >= 4) windows.delete(windows.keys().next().value)
    const plan = calmDay(day, seed)
    // 快览只占雨歇后、秋雾前的时段，保留原先的雷暴、蛙鸣和星夜。
    const autumn = previewAtDay(growingYear(day) * daysPerYear + seasons.autumn.start - 1)
    const middle = previewAtDay(plan.start + plan.duration * .5 / 24)
    const show = Math.min(autumn - 2 - plan.duration, Math.max(autumn - 15.5, middle - plan.duration / 2))
    windows.set(key, { ...plan, autumn, show })
  }
  return windows.get(key)
}

// seconds 以断枝为零，before 以风雨抵岸为零，after 以雨后清晨为零。
// 跨年痕迹一律按连续日数，只有肢体动作和出入画按播放秒数。
export function stormStory(s) {
  if (!s.titleScreen || s.worldDay == null || s.worldSeed == null) return null
  const day = peachStorm(s.worldSeed, s.yearIndex)
  if (day == null) return null
  const days = s.worldDay - day
  if (days < -45 || days >= 6 * daysPerYear) return null
  const quick = s.dayIndex == null
  const { start, duration, show, date, autumn } = planFor(day, s.worldSeed)
  const now = previewAtDay(s.worldDay)
  const seconds = quick ? now - previewAtDay(day) : days * 24
  const before = quick ? now - (autumn - 15 * previewSeconds / 24) : seconds + 1.6
  const after = quick ? now - show : (s.worldDay - start) * 24
  const weathered = ease(days / (3 * daysPerYear))
  const remaining = 1 - ease((days / daysPerYear - 5.75) * 4)
  return { day, days, seconds, before, after, duration, date, weathered, remaining, sunset: autumn - now }
}

// 快览只在折枝当年加一轮日出日落。新一天从夜色里渐亮，秋初仍衔接原来的凌晨四点。
export function prepareStormStory(s) {
  const story = stormStory(s)
  s.stormStory = story
  if (!story || !story.duration) return
  const { date, after, duration, sunset } = story
  if (s.dayIndex != null) {
    // 船夫上岸的这一天停渡，留出空钓位。整天预留，免得半途截断进场动作。
    if (s.dayIndex !== date) return
    s.fishingWindow = null
    s.boat = null
    s.boatProgress = s.boatAlpha = 0
    if (['ducks', 'swallow', 'dragonfly'].includes(s.life)) s.lifeAlpha = 0
    return
  }
  if (sunset <= 0 || after < -6) return
  s.fishingWindow = null
  const rise = ease((after + 6) / 6)
  const set = ease((after - duration) / Math.min(5, sunset + after - duration))
  const normal = 28 - sunset * 24 / previewSeconds
  const hour = 31 + 9 * ease(after / duration)
  const light = normal + (hour - normal) * rise + (normal + 24 - hour) * set
  Object.assign(s, daylight(light % 24))
  s.detailAlpha *= 1 - rise
}
