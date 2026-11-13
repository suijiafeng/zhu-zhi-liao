import { ease } from './time.js'
import { daysPerYear, growingYear, seasons, seasonOrder, seasonLength, previewSeconds } from './seasons.js'
import { growthRandom } from './phenology.js'
import { seedFor } from './random.js'

export function dockCats(scene) {
  if (scene.shelter >= 1) return []
  if (!scene.titleScreen) return [{ id: 'ginger', size: 1 }]
  if (scene.worldDay == null || scene.worldSeed == null) return seasonalCats(scene)

  // 每十六年有一家新来客。第一家早些相遇，后来的灰猫在第二个春天才到。
  const { worldDay, worldSeed, yearIndex = growingYear(worldDay) } = scene
  const generation = Math.floor(yearIndex / 16)
  const year = yearIndex - generation * 16
  const spring = seasons.spring.start - 1 + generation * 16 * daysPerYear
  const day = worldDay - spring
  const roll = growthRandom(seedFor(worldSeed, generation), 'cats')
  const arrival = generation ? roll(7, 30) : 0
  const meet = (generation ? daysPerYear : 0) + roll(38, 58)
  const birth = (generation ? 2 * daysPerYear : 0) + roll(98, 107)
  const gingerBorn = arrival - roll(140, 265)
  const silverBorn = meet - roll(390, 660)
  const silverLeaves = roll(10.3, 11.7) * daysPerYear
  const gingerLeaves = roll(12.6, 13.8) * daysPerYear
  const lastVisit = roll(14.5, 14.96) * daysPerYear
  const stripe = generation > 0 && roll() < .45
  const dates = growthRandom(seedFor(worldSeed, yearIndex), 'cats')
  const away = year * daysPerYear + dates(82, 195)
  const daysPerSecond = scene.dayOfYear ? 1 / 24 : seasonLength(scene.season) / previewSeconds

  function visit(id, born, from, until, absence = 0) {
    if (absence) {
      if (day < away) until = Math.min(until, away)
      else from = Math.max(from, away + absence)
    }
    if (day < from || day >= until) return null
    const age = (day - born) / daysPerYear
    const old = ease((age - 9) / 3)
    const walk = (2.25 + old * 1.7) * daysPerSecond
    return {
      id, key: id + '-' + generation, born: spring + born, age, old,
      young: 1 - ease(age / 1.45),
      arrival: 1 - ease((day - from) / walk), departure: ease(1 - (until - day) / walk),
    }
  }

  const silver = visit('silver', silverBorn, meet, silverLeaves, year >= 8 ? dates(90, 155) : 0)
  const ginger = visit('ginger', gingerBorn, arrival, gingerLeaves)
  const blaze = visit('blaze', birth, birth, lastVisit, year >= 5 && year <= 7 ? dates(8, 23) : 0)
  const close = ease((day - meet) / 95)
  const family = ease((day - birth) / 115)
  const inherit = ease((day - gingerLeaves) / 20)
  const cats = []
  if (silver) cats.push({ ...silver, size: .87, x: 58 - 24 * close + 16 * family,
    curl: blaze ? (1 - ease(blaze.age / .8)) * ease((scene.rain ?? 0) * 3) : 0,
    faceLeft: true, delay: .24, offset: 11 })
  if (ginger) cats.push({ ...ginger, size: .96 - .32 * ginger.young, blaze: stripe,
    x: -43 * ease((day - meet) / 10) + 17 * close - 57 * family })
  if (blaze) cats.push({ ...blaze, parents: ['ginger-' + generation, 'silver-' + generation],
    size: .44 + .61 * ease(blaze.age / .88), round: ease((blaze.age - 5) / 3),
    x: -15 * family * (1 - inherit), y: 14 * (1 - inherit), delay: .12, offset: 23 })
  return cats
}

// 没有连续年历的单季场景仍以季内进度安排一家三口。
function seasonalCats({ season, seasonProgress, dayOfYear, plantSeed }) {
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
