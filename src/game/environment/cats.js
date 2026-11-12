import { ease } from './time.js'
import { seasonOrder, seasonLength, previewSeconds } from './seasons.js'
import { growthRandom } from './phenology.js'

// 码头上的一家跟着物候生活。进出码头只用几步，长大却要花上大半个季节。
export function dockCats({ titleScreen, season, seasonProgress, dayOfYear, plantSeed, shelter = 0 }) {
  if (shelter >= 1) return []
  if (!titleScreen) return [{ id: 'ginger', size: 1 }]
  const age = seasonOrder.indexOf(season) + seasonProgress
  const pace = dayOfYear ? 24 * seasonLength(season) : previewSeconds
  const step = start => ease((age - start) * pace / 2.1)
  // 快览沿用原有节拍。逐日观景只在初春换一组日期，避雨或跨年都不会让幼猫变小。
  const roll = growthRandom(plantSeed, 'cats')
  const date = (time, range) => plantSeed == null ? time : roll(time - range, time + range)
  const meet = step(date(.59, .1))
  const family = step(date(1.13, .08))
  const grow = ease((age - date(1.91, .08)) / .54)
  const firstAt = date(2.09, .05)
  const secondAt = firstAt + date(.1, .03)
  const first = step(firstAt), second = step(secondAt)
  const winter = step(date(3.15, .1))
  const cats = []
  if (meet && first < 1) {
    cats.push({ id: 'silver', size: .87, x: 39, faceLeft: true, delay: .24,
      arrival: 1 - meet, departure: first, offset: 11 })
  }
  if (second < 1) {
    cats.push({ id: 'ginger', size: .7 + .26 * ease(age / .63),
      x: -32 * meet - 22 * family, arrival: 1 - step(0), departure: second })
  }
  if (family && winter < 1) {
    cats.push({ id: 'blaze', size: .44 + grow * .62, round: ease((age - (secondAt - .03)) / .49),
      x: -6, delay: .12, y: 11 * (1 - second), arrival: 1 - family, departure: winter, offset: 23 })
  }
  return cats
}
