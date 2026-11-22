import { homeEnvironment } from './home.js'
import { peachStorm } from './peachStorm.js'
import { dayAtPreview, daysPerYear, growingYear, previewAtDay, previewSeconds, seasons } from './seasons.js'
import { daylight, ease } from './time.js'
import { createYear } from './year.js'

// 取夏末真正放晴的一段白天。按这个日子的天气排一次，离线回来无需重演暴雨。
const windows = new Map()
function calmDay(day, seed) {
  const start = previewAtDay(day)
  const year = createYear(start, seed)
  const at = when => year(start + (when - day) * 24)
  const autumn = growingYear(day) * daysPerYear + seasons.autumn.start - 1
  let best = { start: day, duration: 0 }
  // 快览中夏夜雨停到秋雾起来之间，以这个晴日为第二个清晨。
  for (let date = Math.floor(day) + 1; date < autumn; date++) {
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
    const show = autumn - 15.5
    const midnight = homeEnvironment(autumn - 4 * previewSeconds / 24, seed)
    // 两种速度在雨后都用一秒看一小时，余下的夏日仍在入秋前走完。
    const fast = [day, dayAtPreview(show), dayAtPreview(show + plan.duration), dayAtPreview(autumn)]
    const real = [day, plan.start, plan.start + plan.duration / 24, fast[3]]
    windows.set(key, { ...plan, autumn, show, fast, real, nightSky: midnight.skyEvent })
  }
  return windows.get(key)
}

// 仅重新分配折枝到秋初的时间。保存世界日期，反向换算可从同一帧恢复快览。
export function stormCalendar(day, seed, reverse = false) {
  const year = growingYear(day)
  const date = day - year * daysPerYear + 1
  if (date < seasons.summer.start || date >= seasons.autumn.start) return day
  const storm = peachStorm(seed, year)
  if (storm == null || year !== growingYear(storm) || day <= storm) return day
  const { fast, real, duration } = planFor(storm, seed)
  if (!duration) return day
  const from = reverse ? real : fast
  const to = reverse ? fast : real
  const i = day < from[1] ? 0 : day < from[2] ? 1 : 2
  const p = (day - from[i]) / (from[i + 1] - from[i])
  return to[i] + (to[i + 1] - to[i]) * p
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
  const { start, duration, show, date, autumn, nightSky } = planFor(day, s.worldSeed)
  const now = previewAtDay(s.previewDay ?? s.worldDay)
  const seconds = quick ? now - previewAtDay(day) : days * 24
  const before = quick ? now - (autumn - 15 * previewSeconds / 24) : seconds + 1.6
  const after = quick ? now - show : (s.worldDay - start) * 24
  const weathered = ease(days / (3 * daysPerYear))
  const remaining = 1 - ease((days / daysPerYear - 5.75) * 4)
  return { day, days, seconds, before, after, duration, date, weathered, remaining, nightSky, sunset: autumn - now }
}

// 快览只在折枝当年加一轮日出日落。新一天从夜色里渐亮，秋初仍衔接原来的凌晨四点。
export function prepareStormStory(s) {
  if (s.titleScreen && s.dayIndex == null && s.previewDay == null && s.worldDay != null) {
    s.previewDay = s.worldDay
    s.worldDay = stormCalendar(s.previewDay, s.worldSeed)
  }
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
  // 原先午夜的天象等第二次入夜再出现。沿用流星划过天空的速度，秋雾前收尾。
  const age = after - duration - 1.65
  if (age >= 0) {
    s.skyEvent = story.nightSky
    s.skyAge = age
    s.skyProgress = age / (age + sunset)
    s.detailAlpha = ease(age / .7) * ease(sunset / .9)
  }
}
