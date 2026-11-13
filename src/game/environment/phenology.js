import { visualRand } from '../utils.js'

// 每个生长年从春初算起。各用自己的序列，增减一种景物不影响其他景物。
const streams = { cats: 0x636174, ducks: 0x647563, peach: 0x706561, pond: 0x706f6e }

export function growthRandom(plantSeed, group, fallbackSeed) {
  const visualSeed = plantSeed == null ? fallbackSeed : Math.imul(plantSeed, 0x9e3779b1) ^ streams[group]
  const seed = { visualSeed }
  return (from = 0, to = 1) => visualRand(seed, from, to)
}
