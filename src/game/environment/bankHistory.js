import { peachStorm } from './peachStorm.js'
import { daysPerYear, growingYear, seasons } from './seasons.js'
import { seedFor } from './random.js'
import { ease } from './time.js'

// 冬末叠入的春景已经是下一年。提前用同一年的石块，免得过了春初再跳一次。
export function bankYear(scene, season) {
  if (!scene.titleScreen || scene.worldSeed == null || scene.yearIndex == null) return
  return scene.yearIndex + Number(scene.season === 'winter' && season === 'spring')
}

// 桥脚四处石料轮流修补，其余地方保留原来的苔痕。可以直接查到许多年以后的状态。
export function bridgeHistory(seed, year) {
  const pattern = seedFor(seed, 0xb82)
  const interval = 7 + pattern % 5
  const first = 4 + (pattern >>> 8) % 4
  return Array.from({ length: 4 }, (_, index) => {
    const order = (index + (pattern >>> 16)) % 4
    const start = first + order * interval
    const cycle = interval * 4
    const repaired = year < start ? null : start + Math.floor((year - start) / cycle) * cycle
    const age = repaired == null ? year : year - repaired
    return {
      fresh: repaired == null ? 0 : 1 - ease(age / 7),
      moss: ease(age / 12),
      pattern: seedFor(pattern, index),
    }
  })
}

// 两岸每户民居按 24～34 年错峰经历白墙泛黄、墙脚洇渍与重新粉刷一新。
export function houseAging(seed, year, side, index) {
  const h = seedFor(seed ^ 0x686f7573, side * 100 + index)
  const cycle = 24 + h % 11
  const age = (year + (h >>> 5) % cycle) % cycle
  return {
    fresh: 1 - ease(age / 5),
    patina: ease(age / (cycle * .8)),
    stain: ease((age - cycle * .38) / (cycle * .55)),
  }
}

export function villageRefreshSummary(seed, year) {
  let fresh = 0, aged = 0
  for (const side of [1, -1]) {
    for (let i = 0; i < 6; i++) {
      const a = houseAging(seed, year, side, i)
      if (a.fresh > .4) fresh++
      else if (a.patina > .68) aged++
    }
  }
  return { fresh, aged }
}

// 栈桥十块木板与麻绳按连续年历错峰风化、平滑翻修，跨冬春换年不跳色。
export function dockHistory(seed, year, worldDay = null) {
  const pattern = seedFor(seed, 0x646f636b)
  const cycle = 18 + pattern % 5
  const now = worldDay != null ? Math.max(0, (worldDay - (seasons.spring.start - 1)) / daysPerYear) : year
  const planks = Array.from({ length: 10 }, (_, index) => {
    const batch = (index + (pattern >>> 4)) % 4
    const first = 7 + batch * Math.floor(cycle / 4)
    const repaired = now < first ? null : first + Math.floor((now - first) / cycle) * cycle
    const age = repaired == null ? now : now - repaired
    const fadeIn = repaired == null ? 0 : ease(age / .35)
    return {
      fresh: repaired == null ? 0 : fadeIn * (1 - ease(age / 5.5)),
      wear: ease(age / (cycle * .82)),
      moss: ease((age - cycle * .45) / (cycle * .5)),
    }
  })
  const ropeCycle = 14 + (pattern >>> 8) % 4
  const ropeAge = (now + (pattern >>> 12) % ropeCycle) % ropeCycle
  return {
    planks,
    ropeFresh: ease(ropeAge / .35) * (1 - ease(ropeAge / 4)),
    ropeWear: ease(ropeAge / (ropeCycle * .85)),
  }
}

// 树干持续增粗，约八十年一轮枯荣：青壮繁花、晚年苍劲疏朗，老去后在旧桩旁抽出新桃苗。
export function peachHistory(seed, year, worldDay = year * daysPerYear + seasons.spring.start - 1) {
  const pattern = seedFor(seed, 0x9a63)
  const cycle = 76 + (pattern >>> 4) % 9
  const generation = Math.floor(year / cycle)
  const localAge = year - generation * cycle
  const growth = generation === 0 ? 1 : ease((localAge + .8) / 11)
  const age = 1 - Math.exp(-localAge / (22 + pattern % 9))
  const senile = ease((localAge - (cycle - 15)) / 13)
  const stump = generation > 0 ? 1 - ease((localAge - 8) / 14) : 0
  const prop = generation > 0 ? 1 - ease((localAge - 5) / 3) : 0
  const storm = peachStorm(seed, year, pattern)
  const since = storm != null && worldDay >= storm ? year - growingYear(storm) : Infinity
  return {
    generation,
    localAge,
    cycle,
    growth,
    senile,
    stump,
    prop,
    // 幼苗缩放统一由 drawPeachTree 的 c.scale 承担，避免树干被双重缩细。
    trunk: 19 + 21 * age,
    bark: age,
    stormDay: storm != null && growingYear(storm) === year ? storm : null,
    scar: growth > .7 ? 1 - ease(since / 16) : 0,
    shoot: since === 0 ? 0 : .25 + .75 * ease((since - 1) / 8),
    sprouting: since === 1,
    lower: growth > .6 ? ease((localAge - 5 - (pattern >>> 24) % 5) / 16) : 0,
  }
}
