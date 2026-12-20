import { STORAGE } from '../constants.js'
import { homeEnvironment } from './home.js'
import { previewStartSeconds } from './preview.js'
import { dayAtPreview, daysPerYear, previewAtDay, seasons } from './seasons.js'
import { stormCalendar } from './stormStory.js'
import { createYear } from './year.js'

// 离开水乡后，现实的 24 小时对应完整的 365 天。系统时钟回拨时不倒退。
const daysAway = (from, to) => Math.max(0, to - from) / 86_400_000 * daysPerYear
let unsaved

function readWorld() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE.world))
    if (saved && saved.seed === (saved.seed >>> 0) &&
        Number.isFinite(saved.day) && saved.day >= seasons.spring.start - 1 && saved.day < 2 ** 40 &&
        Number.isSafeInteger(saved.savedAt) && saved.savedAt >= 0) {
      if (!unsaved || (saved.seed === unsaved.seed && saved.day > unsaved.day)) return saved
    }
  } catch {
    // 禁用存储或存档损坏时，优先沿用本页未能写入的进度。
  }
  return unsaved
}

export function currentWorldSeed(now = Date.now()) {
  return readWorld()?.seed ?? (now >>> 0)
}

// 读取当前水乡的种子与对应的快览秒数，供「纪年」无缝承接当前画面时刻且不写回存档。
export function currentWorldMoment(now = Date.now()) {
  const saved = readWorld()
  const seed = saved?.seed ?? (now >>> 0)
  const day = saved ? saved.day + daysAway(saved.savedAt, now) : dayAtPreview(previewStartSeconds(seed))
  return { seed, seconds: previewAtDay(stormCalendar(day, seed, true)) }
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
  const saved = readWorld()
  const seed = saved?.seed ?? (now >>> 0)
  const day = saved ? saved.day + daysAway(saved.savedAt, now) : dayAtPreview(previewStartSeconds(seed))
  const start = previewAtDay(preview ? stormCalendar(day, seed, true) : day)
  const year = preview ? null : createYear(start, seed)
  let offset = start - startTime
  let stoppedAt = null
  let nextSave = startTime + 5

  function dayAt(t) {
    return preview ? stormCalendar(dayAtPreview(t + offset), seed) : day + (t + offset - start) / 24
  }

  function save(t, savedAt, from = null) {
    // 另一个窗口可能已走得更远。仅从后台恢复时，才给两份进度各自补上离开的时间。
    const current = dayAt(t)
    const shared = readWorld()
    let latest = from === null ? current : current + daysAway(from, savedAt)
    if (shared?.seed === seed) {
      const away = from === null ? 0 : daysAway(shared.savedAt, savedAt)
      latest = Math.max(latest, shared.day + away)
    }
    if (latest > current) {
      if (preview) offset = previewAtDay(stormCalendar(latest, seed, true)) - t
      else offset += (latest - current) * 24
    }
    writeWorld({ seed, day: latest, savedAt })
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
    moment(t) {
      return {
        seed,
        seconds: preview ? t + offset : previewAtDay(stormCalendar(dayAt(t), seed, true)),
      }
    },
    stop(t, now = Date.now()) {
      if (stoppedAt !== null) return
      stoppedAt = now
      save(t, now)
    },
    resume(t, now = Date.now()) {
      if (stoppedAt === null) return false
      save(t, now, stoppedAt)
      stoppedAt = null
      return true
    },
  }
}
