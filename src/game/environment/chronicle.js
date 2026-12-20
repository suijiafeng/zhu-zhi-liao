import { homeEnvironment } from './home.js'
import { stormCalendar } from './stormStory.js'
import { growingYear, previewAtDay, previewSeconds, previewYear, seasonOrder, seasons } from './seasons.js'
import { previewFor } from './preview.js'
import { catLifecycleAt } from './cats.js'
import { ferryYear } from './fishing.js'
import { yearsAfloat } from './boatPass.js'
import { peachHistory } from './bankHistory.js'
import { peachStorm } from './peachStorm.js'
import { weatherTypes } from './weather.js'

export const TIMELINE_YEARS = 100
export const TIMELINE_SPAN = TIMELINE_YEARS * previewYear
export const TIMELINE_OFFSET = 4 * previewSeconds / 24
export const TIMELINE_SPEEDS = [1, 4, 12]

const seasonNames = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' }

export function centuryOf(seconds) {
  return Math.max(0, Math.floor((seconds + TIMELINE_OFFSET) / TIMELINE_SPAN))
}

export function centuryBounds(century) {
  const min = century === 0 ? 0 : century * TIMELINE_SPAN - TIMELINE_OFFSET
  const max = (century + 1) * TIMELINE_SPAN - TIMELINE_OFFSET - 1
  return { min, max, startYear: century * TIMELINE_YEARS + 1, endYear: (century + 1) * TIMELINE_YEARS }
}

export function formatTimelineStamp(scene) {
  const year = (scene.yearIndex ?? 0) + 1
  const season = seasonNames[scene.season] ?? '春'
  const weather = weatherTypes[scene.weather]?.name ?? ''
  return `第 ${year} 年 · ${season}${weather ? ' · ' + weather : ''}`
}

function realBoatSecond(seed, fromYear, maxYear) {
  for (let yr = fromYear; yr <= maxYear; yr++) {
    if (!ferryYear(seed, yr)) continue
    const p = previewFor(seed, yr)
    const crossing = p.crossings[0]
    if (!crossing) continue
    const midClock = crossing.start + (crossing.end - crossing.start) * .35
    return { year: yr + 1, seconds: yr * previewYear + midClock * previewSeconds / 24 - TIMELINE_OFFSET }
  }
  return null
}

function realChairSecond(seed, yr) {
  const p = previewFor(seed, yr)
  const season = p.rest ?? 'summer'
  const idx = seasonOrder.indexOf(season)
  const hour = season === 'autumn' ? 13 : season === 'spring' ? 8.5 : 5.5
  return yr * previewYear + (idx * 24 + hour) * previewSeconds / 24 - TIMELINE_OFFSET
}

function stormInRange(seed, fromYear, toYear) {
  for (let yr = fromYear; yr <= toYear; yr++) {
    const day = peachStorm(seed, yr)
    if (day != null && growingYear(day) === yr) return day
  }
  return null
}

// 为指定百年卷动态算出该百年内真实存在的转折刻度（猫历、船夫交桨、第 60 年摇椅、桃树枯荣与风暴）。
export function chronicleMilestones(seed, century = 0) {
  const startYr = century * TIMELINE_YEARS
  const endYr = startYr + TIMELINE_YEARS - 1
  const list = []

  if (century === 0) {
    const cat = catLifecycleAt(seed, seasons.spring.start - 1, 0)
    const silverYr = growingYear(cat.silverLeavesDay + 20) + 1
    const soloYr = growingYear(cat.gingerLeavesDay + 20) + 1
    list.push(
      { year: 1, seconds: 2, label: '第 1 年 · 独猫初春' },
      { year: 1, seconds: Math.max(4, previewAtDay(cat.meetDay) + 2), label: '第 1 年 · 两猫相遇' },
      { year: 1, seconds: Math.max(60, previewAtDay(cat.birthDay) + 3), label: '第 1 年 · 添丁三口' },
      { year: 5, seconds: 4 * previewYear + 14, label: '第 5 年 · 回头鸭与童伴招手' },
      { year: silverYr, seconds: Math.max(0, previewAtDay(cat.silverLeavesDay + 30)), label: `第 ${silverYr} 年 · 灰猫远去` },
      { year: soloYr, seconds: Math.max(0, previewAtDay(cat.gingerLeavesDay + 30)), label: `第 ${soloYr} 年 · 白额独坐` },
      { year: 17, seconds: 16 * previewYear + 24, label: '第 17 年 · 空位四年与次代猫' },
      { year: 21, seconds: 20 * previewYear + 24, label: '第 21 年 · 旧篓归来与新藤椅' },
    )
  } else {
    const catGen = Math.ceil(startYr / 16)
    const catYr = catGen * 16
    if (catYr <= endYr) {
      list.push({ year: catYr + 1, seconds: catYr * previewYear + 12, label: `第 ${catYr + 1} 年 · 第 ${catGen + 1} 代新猫初来` })
    }
    const emptyYr = Math.ceil((startYr - 16) / 60) * 60 + 16
    if (emptyYr >= startYr && emptyYr <= endYr) {
      list.push({ year: emptyYr + 1, seconds: emptyYr * previewYear + 24, label: `第 ${emptyYr + 1} 年 · 空位四年` })
    }
    const returnYr = Math.ceil((startYr - 20) / 60) * 60 + 20
    if (returnYr >= startYr && returnYr <= endYr) {
      list.push({ year: returnYr + 1, seconds: returnYr * previewYear + 24, label: `第 ${returnYr + 1} 年 · 旧篓归来与新藤椅` })
    }
  }

  // 本百年内的船夫交桨后第一趟真实出船
  const offset = yearsAfloat(0, seed)
  const firstSwitch = Math.ceil((startYr + offset) / 40) * 40 - offset
  if (firstSwitch >= startYr && firstSwitch <= endYr) {
    const boat = realBoatSecond(seed, firstSwitch, Math.min(endYr, firstSwitch + 6))
    if (boat) list.push({ year: boat.year, seconds: boat.seconds, label: `第 ${boat.year} 年 · 新船夫接桨` })
  }

  // 本百年内的六十年柳下摇椅（按真实 rest 季定位）
  const chairYr = Math.ceil((startYr - 59) / 60) * 60 + 59
  if (chairYr >= startYr && chairYr <= endYr) {
    list.push({ year: chairYr + 1, seconds: realChairSecond(seed, chairYr), label: `第 ${chairYr + 1} 年 · 柳下摇椅听竹蝉` })
  }

  // 本百年内的桃树枯荣新苗
  const peachCycle = peachHistory(seed, 0).cycle
  const peachGen = Math.max(1, Math.ceil(startYr / peachCycle))
  const saplingYr = peachGen * peachCycle + 1
  if (saplingYr >= startYr && saplingYr <= endYr) {
    list.push({ year: saplingYr + 1, seconds: saplingYr * previewYear + 12, label: `第 ${saplingYr + 1} 年 · 老桩抽出新桃苗` })
  }

  // 本百年内首次夏日折枝风暴
  const stormDay = stormInRange(seed, Math.max(16, startYr), endYr)
  if (stormDay != null) {
    const stormYear = growingYear(stormDay) + 1
    list.push({ year: stormYear, seconds: Math.max(0, previewAtDay(stormDay) - 12), label: `第 ${stormYear} 年 · 折枝风暴` })
  }

  return list.sort((a, b) => a.seconds - b.seconds)
}

// 单一时间主线时钟：与绘制时钟 t 同步变速与暂停，支持原地 seek 而不重建画布。
export function createChronicleClock(seed, anchorSeconds, startTime) {
  let baseTime = startTime
  let baseSeconds = Math.max(-TIMELINE_OFFSET, anchorSeconds)

  return {
    at(t) {
      const sec = Math.max(-TIMELINE_OFFSET, baseSeconds + (t - baseTime))
      const frame = homeEnvironment(sec, seed)
      frame.previewDay = frame.worldDay
      frame.worldDay = stormCalendar(frame.previewDay, seed)
      frame.timelineSeconds = sec
      return frame
    },
    seek(targetSeconds, t) {
      baseSeconds = Math.max(-TIMELINE_OFFSET, targetSeconds)
      baseTime = t
    },
    moment(t) {
      return { seed, seconds: Math.max(-TIMELINE_OFFSET, baseSeconds + (t - baseTime)) }
    },
    stop() {},
    resume() { return false },
  }
}
