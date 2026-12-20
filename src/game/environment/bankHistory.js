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

// 两岸每户民居按约一代人（14～19 年）错峰经历焕新、盛年、斑驳补灰、老墙爬藤与一年搭架翻修，保证二十年内每户皆有跨代变化。
export function houseAging(seed, year, side, index) {
  const h = seedFor(seed ^ 0x686f7573, side * 100 + index)
  const cycle = 14 + h % 6
  const raw = year + (h >>> 5) % cycle
  const era = Math.floor(raw / cycle)
  const age = raw % cycle
  const scaffold = age === cycle - 1
  const midPeriod = 7 + ((h >>> 15) % 4)
  const midShift = (Math.floor((year + ((h >>> 19) % midPeriod)) / midPeriod) + ((h >>> 23) & 3)) % 4
  return {
    cycle,
    era,
    age,
    fresh: 1 - ease(age / 3.5),
    patina: ease(age / (cycle * .78)),
    stain: ease((age - cycle * .28) / (cycle * .52)),
    moss: ease((age - cycle * .4) / (cycle * .45)),
    vine: scaffold ? .3 : ease((age - cycle * .48) / (cycle * .38)),
    patch: age >= Math.floor(cycle * .44) && !scaffold,
    reTile: age <= 2,
    scaffold,
    style: (era + ((h >>> 11) & 3)) % 4,
    midShift,
    gardenGrowth: scaffold ? .22 : ease((age + 1) / (cycle - 1)),
  }
}

// 整座村庄按 16～20 年节律演化：兴旺与古朴起伏、远塔修缮、驳岸补石生苔、屋后林木消长与远岸泊舟。
export function villageHistory(seed, year) {
  const p = seedFor(seed, 0x76696c6c)
  const prosperCycle = 16 + p % 5
  const prosperPhase = ((year + (p >>> 5) % prosperCycle) % prosperCycle) / prosperCycle
  const prosperity = .5 + .5 * Math.sin(prosperPhase * Math.PI * 2)

  const pagodaCycle = 16 + (p >>> 9) % 4
  const pagodaAge = (year + (p >>> 13) % pagodaCycle) % pagodaCycle
  const pagodaScaffold = pagodaAge === pagodaCycle - 1

  // 远岸空乌篷小舟按 3～5 年间歇停泊并变换左右岸与位置，避免静止二十年。
  const boatSlot = Math.floor((year + ((p >>> 18) % 4)) / 4)
  const boatHash = seedFor(seed ^ 0x626f6174, boatSlot)
  const mooredBoat = boatHash % 5 < 3 ? {
    side: (boatHash >>> 3) & 1 ? 1 : -1,
    pos: .34 + ((boatHash >>> 6) % 42) / 100,
    darkCanopy: Boolean((boatHash >>> 12) & 1),
  } : null

  return {
    prosperity,
    festive: prosperity > .7,
    pagoda: {
      cycle: pagodaCycle,
      age: pagodaAge,
      fresh: 1 - ease(pagodaAge / 3.5),
      patina: ease(pagodaAge / (pagodaCycle * .78)),
      moss: pagodaScaffold ? .2 : ease((pagodaAge - pagodaCycle * .42) / (pagodaCycle * .45)),
      scaffold: pagodaScaffold,
    },
    mooredBoat,
    bankStone(side, segment) {
      const s = seedFor(seed ^ 0x71756179, side * 200 + segment)
      const cycle = 12 + s % 7
      const age = (year + (s >>> 5) % cycle) % cycle
      return {
        fresh: 1 - ease(age / 3),
        moss: ease((age - cycle * .36) / (cycle * .48)),
        grass: ease((age - cycle * .52) / (cycle * .4)),
      }
    },
    thicketGrowth(side, slot) {
      const s = seedFor(seed ^ 0x74726565, side * 120 + slot)
      const cycle = 14 + s % 7
      const phase = ((year + (s >>> 5) % cycle) % cycle) / cycle
      return .84 + .32 * (.5 - .5 * Math.cos(phase * Math.PI * 2))
    },
  }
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
