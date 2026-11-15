import { daysPerYear, growingYear, seasons } from './seasons.js'
import { seedFor } from './random.js'
import { ease } from './time.js'

// 住在同一片河湾，换代的年份各不相同。第一次见到它们时也已经有了各自的年纪。
const residents = {
  koi: { years: 32, grow: 15, seed: 0x6b6f69 },
  frog: { years: 5, grow: 1, seed: 0x66726f67 },
  turtle: { years: 66, grow: 28, seed: 0x677569 },
  egret: { years: 16, grow: 3, seed: 0x656772 },
}

// 在同一片浅水里学捕鱼。小白鹭跟着大鸟学伸颈，还常常扑空。
export function egretVisit(scene) {
  const bird = riverResident(scene)
  if (!bird) return
  const chance = .22 + .6 * bird.grown
  return {
    caught: seedFor(bird.markings, scene.dayIndex ?? scene.yearIndex) / 2 ** 32 < chance,
    child: Math.floor(bird.age) === 5 + bird.markings % 4 && scene.season !== 'winter',
  }
}

export function riverResident({ titleScreen, life, worldDay, worldSeed, yearIndex }) {
  const species = residents[life]
  if (!titleScreen || !species || worldDay == null || worldSeed == null) return
  const { years, grow, seed } = species
  const origin = seedFor(worldSeed, seed)
  const elapsed = (worldDay - seasons.spring.start + 1) / daysPerYear + origin % years
  const generation = Math.floor(elapsed / years)
  const age = elapsed - generation * years
  return {
    age, grown: ease(age / grow),
    markings: seedFor(origin, generation),
    // 蛙每年另选一片叶子，鱼身上的斑和龟甲上的纹留到下一年。
    pad: seedFor(origin, yearIndex ?? growingYear(worldDay)) % 3,
  }
}
