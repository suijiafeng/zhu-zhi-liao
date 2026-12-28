import { ease } from './time.js'
import { daysPerYear, growingYear, seasons, seasonOrder, seasonLength, previewSeconds } from './seasons.js'
import { growthRandom } from './phenology.js'
import { seedFor } from './random.js'

export const CAT_COAT_NAMES = {
  ginger: '橘猫',
  silver: '灰猫',
  tabby: '狸花猫',
  tuxedo: '玄白猫',
  calico: '三花猫',
}

// 供纪年时间轴按当前种子精确推算首代猫一家的相遇、添丁与离去日期，与 familyAt 共用同一随机流。
export function firstCatMilestones(worldSeed) {
  const spring = seasons.spring.start - 1
  const roll = growthRandom(seedFor(worldSeed, 0), 'cats')
  const meet = roll(38, 58)
  const birth = roll(98, 107)
  roll(140, 265)
  roll(390, 660)
  const silverLeaves = roll(10.3, 11.7) * daysPerYear
  const gingerLeaves = roll(12.6, 13.8) * daysPerYear
  const lastVisit = roll(14.5, 14.96) * daysPerYear
  return {
    meetDay: spring + meet,
    birthDay: spring + birth,
    silverLeavesDay: spring + silverLeaves,
    gingerLeavesDay: spring + gingerLeaves,
    lastVisitDay: spring + lastVisit,
  }
}

// 第 1 代保留经典橘/灰/白额；第 2 代起按代次自然轮换狸花、三花、玄白等毛色，不占用原有随机流。
export function generationCoats(worldSeed, generation) {
  if (!generation) return { ginger: 'ginger', silver: 'silver', blaze: 'ginger' }
  const h = seedFor(worldSeed ^ 0x636f6174, generation)
  const lead = ['tabby', 'calico', 'tuxedo', 'ginger'][h % 4]
  const mate = ['silver', 'tuxedo', 'tabby', 'calico'][(h >>> 4) % 4]
  const kit = ['ginger', 'calico', 'tabby', 'tuxedo'][(h >>> 8) % 4]
  return { ginger: lead, silver: mate === lead ? 'silver' : mate, blaze: kit }
}

// 供纪年面板判断当前这代猫的真实生命周期阶段（区分“暂出远门”与“已经离开”）。
export function catLifecycleAt(worldSeed, worldDay, yearIndex = growingYear(worldDay)) {
  const generation = Math.floor(yearIndex / 16)
  const spring = seasons.spring.start - 1 + generation * 16 * daysPerYear
  const day = worldDay - spring
  const roll = growthRandom(seedFor(worldSeed, generation), 'cats')
  const arrival = generation ? roll(7, 30) : 0
  const meet = (generation ? daysPerYear : 0) + roll(38, 58)
  const birth = (generation ? 2 * daysPerYear : 0) + roll(98, 107)
  roll(140, 265)
  roll(390, 660)
  const silverLeaves = roll(10.3, 11.7) * daysPerYear
  const gingerLeaves = roll(12.6, 13.8) * daysPerYear
  const lastVisit = roll(14.5, 14.96) * daysPerYear
  return {
    generation,
    coats: generationCoats(worldSeed, generation),
    arrived: day >= arrival,
    met: day >= meet,
    born: day >= birth,
    silverGone: day >= silverLeaves,
    gingerGone: day >= gingerLeaves,
    allGone: day >= lastVisit,
    meetDay: spring + meet,
    birthDay: spring + birth,
    silverLeavesDay: spring + silverLeaves,
    gingerLeavesDay: spring + gingerLeaves,
  }
}

export function dockCats(scene) {
  if (scene.shelter >= 1) return []
  if (!scene.titleScreen) return [{ id: 'ginger', size: 1 }]
  if (scene.worldDay == null || scene.worldSeed == null) return seasonalCats(scene)

  const cats = familyAt(scene)
  if (scene.stormStory) retreat(scene, cats)
  const guest = scene.fishing?.cat
  if (!guest) return cats
  // 先沿栈桥走回岸上，在画外绕过河湾。等它从石阶走远，才沿原路回码头。
  const cat = cats.find(c => c.key === guest.key)
  if (!cat) return cats
  const { age, left } = scene.fishing
  const walk = Math.min(2.6, (age + left) * .13)
  if (age < walk) cat.departure = ease(age / walk)
  else if (left < walk) cat.arrival = ease(left / walk)
  else return cats.filter(c => c !== cat)
  return cats
}

// 风雨抵岸之前先送走幼猫。逐日观景的渐强段较短，提前走完最后几步。
function retreat(scene, cats) {
  const { before, seconds } = scene.stormStory
  const p = scene.dayIndex == null ? 1 + before / 7 : 1 + (before + .9) / 3.8
  if (!(p > 0 && seconds < 0) || scene.returning) return
  const silver = cats.find(c => c.id === 'silver')
  const kitten = cats.find(c => c.id === 'blaze' && c.age < .21 && !c.arrival)
  if (silver && kitten && !silver.arrival && scene.fishing?.cat?.key !== kitten.key) {
    silver.carry = { kitten, bend: ease((p - .07) / .16), lift: ease((p - .23) / .17) }
  }
  for (const cat of cats) {
    if (cat.key === scene.fishing?.cat?.key) continue
    cat.watch = ease(p / .12)
    if (cat === silver?.carry?.kitten) continue
    const start = cat.id === 'ginger' ? .64 : cat.id === 'silver' ? .4 : .21
    const leave = ease((p - start) / .36)
    cat.departure = Math.max(cat.departure, leave)
  }
}

// 整趟出门按开始时的年龄和天气选一次。即使中途打开，也不会半路换成另一只猫。
export function basketVisitor(scene, visit) {
  const { worldDay, worldSeed, yearIndex, dayIndex, season, fishingWindow } = scene
  if (worldDay == null || worldSeed == null || visit.child || visit.winter || fishingWindow.dry === false) return
  const first = dayIndex ?? yearIndex * daysPerYear + seasons[season].start - 1
  // 逐日看时，隔几天才会有一趟。快览中第一年更常遇见小橘猫。
  const frequency = dayIndex != null ? 4 : yearIndex ? 2 : 1
  if (seedFor(worldSeed ^ 0x636174, first) % frequency) return
  const cats = familyAt(scene, first)
  const cat = cats.findLast(c => c.id !== 'silver' && c.age > .2 && c.age < 2.7 && !(dayIndex != null && c.arrival))
  if (!cat) return
  const time = Math.min(visit.progress, 1 - visit.progress) - .205
  return {
    key: cat.key, coat: cat.coat, blaze: cat.id === 'blaze' || cat.blaze,
    alpha: ease(time / .04), walk: 1 - ease(time / .125), leaving: visit.progress > .5,
  }
}

function familyAt(scene, worldDay = scene.worldDay) {
  // 每十六年有一家新来客。第一家早些相遇，后来的灰猫在第二个春天才到。
  const { worldSeed, yearIndex = growingYear(worldDay) } = scene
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
  const coats = generationCoats(worldSeed, generation)
  const cats = []
  if (silver) cats.push({ ...silver, coat: coats.silver, size: .87, x: 58 - 24 * close + 16 * family,
    curl: blaze ? (1 - ease(blaze.age / .8)) * ease((scene.rain ?? 0) * 3) : 0,
    faceLeft: true, delay: .24, offset: 11 })
  if (ginger) cats.push({ ...ginger, coat: coats.ginger, size: .96 - .32 * ginger.young, blaze: stripe,
    x: -43 * ease((day - meet) / 10) + 17 * close - 57 * family })
  if (blaze) cats.push({ ...blaze, coat: coats.blaze, parents: ['ginger-' + generation, 'silver-' + generation],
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
