import { seedFor } from './random.js'
import { homeGrip } from '../grip.js'
import { previewSeconds, seasonOrder } from './seasons.js'
import { ease } from './time.js'

// 一代人六十年。等孩子长到能独自走下石阶，旧竹篓才又回到石头边。
export function riverFamily(yearIndex) {
  const year = yearIndex % 60
  if (year >= 16 && year < 20) return null
  const elder = year < 16
  return {
    year, elder, grey: elder ? 1 : ease((year - 42) / 16),
    slow: elder ? ease(year / 15) : 0,
    child: year >= 3 && year <= 10,
  }
}

// 首页的手在竖屏会靠近桃树，钓位顺着石岸往桥头挪。
export function fishingSpot({ w, h, quiet }) {
  if (!quiet) return w * .854
  const { narrow, x, y, dx, dy } = homeGrip(w, h)
  const shaft = x + dx * (.73 * h - y) / dy
  return w * (narrow || shaft > .778 * w ? .73 : .854)
}

function tripSeed(family, worldSeed, yearIndex, season, dayIndex) {
  if (!family) return null
  const daily = dayIndex != null
  const seed = seedFor(worldSeed ^ 0x423a, daily ? dayIndex : yearIndex * 4 + seasonOrder.indexOf(season))
  // 第五年的春渡，老人一定带着孩子来。出门时就决定同行，不让孩子在船到时才出现。
  const firstWave = family.year === 4 && season === 'spring'
  const chance = season === 'winter' ? .24 : daily ? .51 : season === 'spring' ? 1 : .78
  if (!firstWave && family.year !== 20 && seed / 2 ** 32 >= chance * (1 - .69 * family.slow)) return null
  return seed
}

// 先保留两次招手、空岸和摇椅交接。其余每隔三到五年一次，给下一次相遇留足三年。
function scheduled(seed, yearIndex, anchors) {
  const year = yearIndex % 60
  if (anchors.includes(year)) return true
  let from = anchors.findLast(y => y < year)
  const until = anchors.find(y => y > year)
  if (from == null || until == null) return false
  while (until - from >= 6) {
    const options = Math.min(3, until - from - 5)
    from += 3 + seedFor(seed, yearIndex - year + from) % options
    if (from === year) return true
  }
  return false
}

export function ferryYear(seed, yearIndex) {
  return scheduled(seed ^ 0x6f34, yearIndex, [0, 4, 16, 20, 60])
}

export function previewOutings(worldSeed, yearIndex, windows, crossings) {
  const family = riverFamily(yearIndex)
  // 新一代的第一年紧接上代最后一次柳下小憩，等孩子随行时再见。
  if (!family || (yearIndex && !scheduled(worldSeed, yearIndex, [4, 14, 20, 49, 59]))) {
    return { fishing: windows.map(() => null) }
  }
  const trips = seasonOrder.filter((season, i) =>
    windows[i] && tripSeed(family, worldSeed, yearIndex, season) != null)
  const visits = crossings.map(({ start }) => seasonOrder[Math.floor(start / 24)])
    .filter(season => trips.includes(season))
  if (!visits.length && trips.length) visits.push(trips[seedFor(worldSeed, yearIndex) % trips.length])
  let rest = family.elder || family.year >= 49 ? ['summer', 'autumn', 'spring'].find(season =>
    !trips.includes(season) && (season !== 'spring' || windows[0].dry)) : null
  // 第六十年必留一季给柳下摇椅听竹蝉，确保红衣孩子这一幕在每个水乡种子都能遇见。
  if (!rest && family.year === 59) {
    const ferrySeasons = crossings.map(({ start }) => seasonOrder[Math.floor(start / 24)])
    rest = ['summer', 'autumn', 'spring'].find(season =>
      !ferrySeasons.includes(season) && (season !== 'spring' || windows[0].dry)) ?? 'summer'
    const drop = visits.indexOf(rest)
    if (drop >= 0) visits.splice(drop, 1)
  }
  // 摇椅还要用原来的干湿时段决定老人几点出门。
  const fishing = windows.map((window, i) =>
    visits.includes(seasonOrder[i]) || rest === seasonOrder[i] ? window : null)
  return { fishing, rest }
}

export function fishingAt(scene) {
  const { fishingWindow: window, worldSeed, yearIndex, dayIndex, season } = scene
  if (!window || !scene.titleScreen || scene.shelter >= 1 || (dayIndex == null && scene.chairDay)) return null
  const daily = dayIndex != null
  const hour = daily ? scene.solarHour : scene.seasonProgress * 24
  if (hour < window.start || hour >= window.end) return null
  const family = riverFamily(yearIndex)
  const seed = tripSeed(family, worldSeed, yearIndex, season, dayIndex)
  if (seed == null) return null
  const winter = season === 'winter'
  const duration = (window.end - window.start) * (daily ? 1 : previewSeconds / 24)
  const progress = (hour - window.start) / (window.end - window.start)
  const age = duration * progress
  const left = duration - age
  // 较短的日子按比例加快走路和收线，仍留出一段完整的等待。
  const walk = Math.min(5.5 + family.slow * 2, duration * .14)
  const sit = Math.min(3.7, duration * .09)
  const send = Math.min(3.4, duration * .08)
  const arrive = Math.min(1, age / walk)
  const retreat = Math.min(1, left / walk)
  const seated = ease((age - walk) / sit) * ease((left - walk) / (.55 * sit))
  // 快览里最后一提比展开长线快。逐日停留本来就短，仍留足时间让人看清收竿。
  const reel = daily ? send : Math.min(send, 1.3)
  const cast = ease((age - walk - sit) / send) * ease((left - walk - .55 * sit) / reel)
  const crossing = scene.life === 'ducks' ? ease((scene.lifeProgress - .57) / .12) *
    ease((.99 - scene.lifeProgress) / .08) : 0
  const boat = scene.boatProgress || 0
  const yieldLine = Math.max(crossing, ease((boat - .44) / .11) * ease((.94 - boat) / .08))
  const bite = !winter && seed % 4 === 1 ? ease((progress - .33) / .035) * ease((.48 - progress) / .08) : 0
  return {
    ...family, x: fishingSpot(scene), age, left, progress, winter, seated, cast,
    walk: 1 - ease(Math.min(arrive, retreat)), leaving: retreat < 1,
    alpha: ease(Math.min(arrive, retreat) / .38) * (1 - scene.shelter),
    basket: ease((age - walk) / (.67 * sit)) * ease((left - walk) / (.45 * sit)),
    castAge: age - walk - sit - send,
    lift: Math.max(yieldLine, bite), catch: bite * (1 - yieldLine),
    summer: season === 'summer',
    nap: seed % 3 === 0 || winter ? ease((progress - .48) / .08) * ease((.73 - progress) / .06) : 0,
    petal: season === 'spring' && !daily && seed % 3 !== 1,
    child: family.child && (!daily || (family.year === 4 && season === 'spring') || seed % 2 === 0),
  }
}
