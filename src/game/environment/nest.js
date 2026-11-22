import { seedFor } from './random.js'
import { daysPerYear, growingYear, seasons } from './seasons.js'
import { ease } from './time.js'
import { isSevereWeather } from './weather.js'

// 回巢的时间与 birds.js 里两趟飞行一致。风暴留下的泥痕按日期变干，
// 春天新泥覆盖后淡去。即使换了一对燕子，旧羽也只来自去年实际衔羽的那一只。
function stormRepair(scene, year, stay, springMud) {
  const story = scene.stormStory
  if (!story || story.seconds < 0 || story.days < 0 || story.duration === 0) return null
  const summer = growingYear(story.day)
  const trace = year === summer ? 1 : year === summer + 1 ? 1 - springMud : 0
  if (!trace) return null
  const single = (summer + 1) % stay === 0
  const progress = story.after / (story.duration ?? 10.6)
  const age = progress * (single ? 7.5 : 10.6)
  const damage = ease(story.seconds / 1.4)
  const mud = ease((age - 6.6) / .8)
  const { weather, darkness = 0, shelter = 0, rain = 0 } = scene
  const safe = scene.season === 'summer' && year === summer && !isSevereWeather(weather)
  return {
    progress,
    flight: safe && progress > 0 && progress < 1
      ? ease(progress / .06) * (1 - Math.max(shelter, ease(rain * 2), ease((darkness - .48) / .45))) : 0,
    gap: 1.58 * damage * (1 - mud),
    mud: mud * trace,
    wet: 1 - ease((scene.worldDay - (story.date ?? story.day) - 8) / 45),
    feather: single ? 0 : ease((age - 9.7) / .8) * trace,
  }
}

// 旧巢每年补泥。巢口只露出最近两圈，春天补上新的一圈时逐渐盖住最旧的。
export function nestAt(scene) {
  const { worldDay, worldSeed, yearIndex = growingYear(worldDay) } = scene
  const day = worldDay - yearIndex * daysPerYear - (seasons.spring.start - 1)
  const seed = worldSeed ^ 0x6e657374
  const year = seedFor(seed, yearIndex)
  const repair = ease((day - 9 - year % 11) / 38)
  const layers = []
  // 一对燕子在这里住三到七年。后来的一对会把绒羽衔到另一侧。
  const stay = 3 + seedFor(seed, -1) % 5
  // 老燕最后一年独自回来察看旧巢，下一年再有新的一对。
  const single = (yearIndex + 1) % stay === 0
  for (let age = 2; age >= 0; age--) {
    const depth = age + repair - 1
    const alpha = age === 0 ? repair : age === 2 ? 1 - repair : 1
    if (!alpha || yearIndex < age) continue
    const spring = yearIndex - age
    layers.push({
      spring, depth: Math.max(0, depth), alpha,
      side: Math.floor(spring / stay) % 2 ? -1 : 1,
      straw: seedFor(seed, spring) % 5,
      wet: age ? 0 : 1 - ease((day - 56) / 28),
    })
  }
  // 冬天巢口风化，来年春燕回到同一处把缺口补齐。
  const storm = stormRepair(scene, yearIndex, stay, repair)
  const chip = Math.max(1 - repair + ease((day - 294) / 54), storm?.gap ?? 0)
  const hatch = 94 + (year >>> 8) % 12
  const leave = 151 + (year >>> 16) % 24
  const young = single ? 0 : ease((day - hatch) / 9) * ease((leave - day) / 9)
  const fledged = single ? 0 : ease((day - leave + 3) / 10) * ease((265 - day) / 32)
  // 有些年份旁边又添了个小巢。空了两冬的泥片渐渐剥落，仍能看出原来的位置。
  const cycle = Math.floor(yearIndex / stay)
  const age = yearIndex % stay + day / daysPerYear
  const sideNest = stay >= 4 && (seedFor(seed, cycle) & 1)
    ? ease((age - 2.07) * 8) * ease((stay - age) / 1.5) : 0
  return { chip, storm, layers, young, fledged, brood: 2 + (year & 1), single, sideNest, built: yearIndex ? 1 : repair }
}
