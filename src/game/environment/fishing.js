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

export function fishingAt(scene) {
  const { fishingWindow: window, worldSeed, yearIndex, dayIndex, season } = scene
  if (!window || !scene.titleScreen || scene.shelter >= 1) return null
  const family = riverFamily(yearIndex)
  if (!family) return null
  const daily = dayIndex != null
  const hour = daily ? scene.solarHour : scene.seasonProgress * 24
  if (hour < window.start || hour >= window.end) return null
  const seed = seedFor(worldSeed ^ 0x423a, daily ? dayIndex : yearIndex * 4 + seasonOrder.indexOf(season))
  const winter = season === 'winter'
  // 第五年的春渡，老人一定带着孩子来。出门时就决定同行，不让孩子在船到时才出现。
  const firstWave = family.year === 4 && season === 'spring'
  const chance = winter ? .24 : daily ? .51 : season === 'spring' ? 1 : .78
  if (!firstWave && family.year !== 20 && seed / 2 ** 32 >= chance * (1 - .69 * family.slow)) return null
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
    child: family.child && (firstWave || !daily || seed % 2 === 0),
  }
}
