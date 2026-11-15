import { seedFor } from './random.js'
import { daysPerYear, growingYear, seasons } from './seasons.js'
import { ease } from './time.js'

// 旧巢每年补泥。巢口只露出最近两圈，春天补上新的一圈时逐渐盖住最旧的。
export function nestAt({ worldDay, worldSeed, yearIndex = growingYear(worldDay) }) {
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
  const chip = 1 - repair + ease((day - 294) / 54)
  const hatch = 94 + (year >>> 8) % 12
  const leave = 151 + (year >>> 16) % 24
  const young = single ? 0 : ease((day - hatch) / 9) * ease((leave - day) / 9)
  const fledged = single ? 0 : ease((day - leave + 3) / 10) * ease((265 - day) / 32)
  // 有些年份旁边又添了个小巢。空了两冬的泥片渐渐剥落，仍能看出原来的位置。
  const cycle = Math.floor(yearIndex / stay)
  const age = yearIndex % stay + day / daysPerYear
  const sideNest = stay >= 4 && (seedFor(seed, cycle) & 1)
    ? ease((age - 2.07) * 8) * ease((stay - age) / 1.5) : 0
  return { chip, layers, young, fledged, brood: 2 + (year & 1), single, sideNest, built: yearIndex ? 1 : repair }
}
