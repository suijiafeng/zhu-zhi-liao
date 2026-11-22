import { STORAGE } from '../constants.js'
import { homeEnvironment } from './home.js'
import { previewStartSeconds } from './preview.js'
import { dayAtPreview, daysPerYear, previewAtDay, seasons } from './seasons.js'
import { stormCalendar } from './stormStory.js'
import { createYear } from './year.js'

// 离开水乡后，现实的 24 小时对应完整的 365 天。系统时钟回拨时不倒退。
const daysAway = (from, to) => Math.max(0, to - from) / 86_400_000 * daysPerYear
let unsaved

function readWorld(now) {
  try {
    const saved = unsaved ?? JSON.parse(localStorage.getItem(STORAGE.world))
    if (saved && saved.seed === (saved.seed >>> 0) &&
        Number.isFinite(saved.day) && saved.day >= seasons.spring.start - 1 && saved.day < 2 ** 40 &&
        Number.isSafeInteger(saved.savedAt) && saved.savedAt >= 0) {
      return { seed: saved.seed, day: saved.day + daysAway(saved.savedAt, now) }
    }
  } catch {
    // 禁用存储或存档损坏时，仍可从随机的季节开始。
  }
  const seed = now >>> 0
  return { seed, day: dayAtPreview(previewStartSeconds(seed)) }
}

function writeWorld(saved) {
  try {
    localStorage.setItem(STORAGE.world, JSON.stringify(saved))
    unsaved = null
  } catch {
    // 浏览器不允许写入时，在当前页面内切换模式仍然接续。
    unsaved = saved
  }
}

// t 只计可见动画秒数。快览按四季等分，逐日观景每秒走一小时。
// 离开期间只移动年历，水波和枝叶不用一次补算一整夜的运动。
export function createWorldClock(preview, startTime, now = Date.now()) {
  const { seed, day } = readWorld(now)
  const start = previewAtDay(preview ? stormCalendar(day, seed, true) : day)
  const year = preview ? null : createYear(start, seed)
  let offset = start - startTime
  let stoppedAt = null
  let nextSave = startTime + 5

  function dayAt(t) {
    return preview ? stormCalendar(dayAtPreview(t + offset), seed) : day + (t + offset - start) / 24
  }

  function save(t, savedAt) {
    writeWorld({ seed, day: dayAt(t), savedAt })
    nextSave = t + 5
  }

  save(startTime, now)
  return {
    at(t) {
      // 意外退出没有 pagehide，定期保存最近看过的进度。
      if (stoppedAt === null && t >= nextSave) save(t, Date.now())
      if (!preview) return year(t + offset)
      const frame = homeEnvironment(t + offset, seed)
      frame.previewDay = frame.worldDay
      frame.worldDay = stormCalendar(frame.previewDay, seed)
      return frame
    },
    stop(t, now = Date.now()) {
      if (stoppedAt !== null) return
      stoppedAt = now
      save(t, now)
    },
    resume(t, now = Date.now()) {
      if (stoppedAt === null) return false
      const days = daysAway(stoppedAt, now)
      if (preview) offset = previewAtDay(stormCalendar(dayAt(t) + days, seed, true)) - t
      else offset += days * 24
      stoppedAt = null
      save(t, now)
      return true
    },
  }
}
