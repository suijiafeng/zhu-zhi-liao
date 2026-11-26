import { fishingAt, riverFamily } from './fishing.js'
import { growingYear } from './seasons.js'
import { ease } from './time.js'

// 和钓位共用整趟出门的天气。快览把阵雨前的夏日和秋雨后的黄昏留给柳荫。
// 快览的每季从凌晨四点算起，逐日沿用当天的太阳时。
function shadeHours(scene) {
  const window = scene.fishingWindow
  if (scene.dayIndex != null) return window?.dry ? window : null
  switch (scene.season) {
    case 'spring': return window?.dry && { start: 3.7, end: 14.4 }
    case 'summer':
      // 有晨雨时七点过后再从屋里出来，若午后有雷雨就在起风前回去。
      return { start: window?.dry ? 2 : 3.2, end: window?.dry && window.end > 9 ? 14.6 : 8.7 }
    case 'autumn': return { start: 10.5, end: 16.4 }
  }
}

export function chairVisit(scene) {
  if (!scene.titleScreen || scene.worldDay == null || scene.season === 'winter' || scene.chairDay === false) return null
  const family = riverFamily(scene.yearIndex ?? growingYear(scene.worldDay))
  // 提旧篓回来的年轻人，要到第五十年才开始坐这把椅子。
  if (!family || (!family.elder && family.year < 49)) return null
  const shade = shadeHours(scene)
  const daily = scene.dayIndex != null
  const hour = daily ? scene.solarHour : scene.seasonProgress * 24
  if (!shade || hour < shade.start || hour >= shade.end) return null

  // 取行程中点判断他这天是否出门钓鱼。连同来回走石阶的时间一起留给右岸。
  const trip = scene.fishingWindow
  if (trip) {
    const middle = (trip.start + trip.end) / 2
    const check = daily ? { solarHour: middle } : { seasonProgress: middle / 24 }
    if (fishingAt({ ...scene, ...check, shelter: 0 })) return null
  }
  const p = (hour - shade.start) / (shade.end - shade.start)
  const edge = Math.min(p, 1 - p)
  const seated = ease((edge - .15) / .11)
  const child = family.year === 59 || family.year < 5
  return {
    ...family, seated, progress: p, child,
    walk: 1 - ease(edge / .16), leaving: p > .5,
    nap: ease((p - .29) / .12) * ease(((child ? .59 : .73) - p) / .075),
  }
}
