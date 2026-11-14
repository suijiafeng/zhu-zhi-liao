import { growthRandom } from './phenology.js'
import { daysPerYear, growingYear, seasons, seasonOrder } from './seasons.js'
import { seedFor } from './random.js'
import { ease } from './time.js'

export function duckFamily({ titleScreen, season, seasonProgress, plantSeed, worldSeed, worldDay,
  yearIndex = growingYear(worldDay), lifeProgress = 0 }) {
  if (!titleScreen) return { growth: 0, gap: -118, passing: 0 }
  const dated = worldDay != null && worldSeed != null
  const generation = dated ? Math.floor(yearIndex / 6) : 0
  const year = dated ? yearIndex - generation * 6 : 0
  const seed = dated ? seedFor(worldSeed, generation) : plantSeed
  const roll = growthRandom(seed, 'ducks')
  const age = year * 4 + seasonOrder.indexOf(season) + seasonProgress
  const growth = ease((age - roll(.27, .42)) / 1.24)
  const catchUp = ease((age - roll(.86, .93)) / 1.12)
  const lead = ease((age - roll(2.113, 2.138)) / .058)
  const gap = -168 + 126 * catchUp + 139 * lead
  const passing = ease((gap + 132) / 55) * ease((90 - gap) / 70)
  if (!dated) return { growth, gap, passing }

  // 第三年夏天，黄绒带两只幼鸭过河。下一代白鸭妈妈就是其中较大的那只。
  const spring = seasons.spring.start - 1 + generation * 6 * daysPerYear
  const born = spring - roll(1, 9)
  const motherBorn = generation ? spring - 4 * daysPerYear + 80 : spring - roll(680, 1320)
  const mother = 'white-' + generation, yellow = 'yellow-' + generation
  const brood = year === 2 && season === 'summer'
  const hatch = spring + 2 * daysPerYear + 80
  const switched = ease((age - 12) / 1.5)
  function duck(key, birthday, parent, offset, feathers, marked = false) {
    return { key, born: birthday, mother: parent, age: (worldDay - birthday) / daysPerYear,
      offset, growth: feathers, marked }
  }
  const members = brood ? [
    duck(yellow, born, mother, 0, 1),
    duck('white-' + (generation + 1), hatch, yellow, -80, ease((worldDay - hatch) / 125)),
    duck('down-' + generation, hatch, yellow, -155, ease((worldDay - hatch) / 138)),
  ] : [
    duck(mother, motherBorn, generation ? 'yellow-' + (generation - 1) : null, -80 * switched, 1),
    duck(yellow, born, mother, -80 * (1 - switched), growth),
    duck('chestnut-' + generation, born, mother, gap, growth, true),
  ]
  // 等待按这一次游过河湾的进度来演。第一次是妈妈等栗顶，多年后是栗顶等妈妈。
  const leader = !brood && gap > 0 ? 2 : 0
  const tail = switched > .5 ? 0 : 2
  const waits = brood || (year === 0 && season === 'spring') || year >= 4
  const behind = waits ? ease((lifeProgress - .16) / .23) * ease((.76 - lifeProgress) / .17) : 0
  // 第四年黄绒从近水一侧超到妈妈前面，换位到一半时两条水道离得最远。
  if (!brood) members[1].passing = 4 * switched * (1 - switched)
  members[tail].offset -= 60 * behind
  members[leader].look = ease((behind - .42) / .58)
  return { growth, gap, passing, members }
}
