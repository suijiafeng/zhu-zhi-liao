import { visualRand } from '../utils.js'
import { atmosphere } from './atmosphere.js'
import { astronomy } from './astronomy.js'
import { vegetation } from './vegetation.js'
import { wildlife } from './wildlife.js'
import { climateOptions, localClimate, moonPhases } from './climate.js'

export const skyEvents = [...atmosphere, ...astronomy]

// 一层只取一项。先确定气候和月相，后面的景物可依赖前面选出的条件。
// key 是需要区分的视觉类别。气温和湿度只参与筛选，不重复计数。
function optionalLayer(key, items, quietWeight) {
  const quiet = { id: null, weight: quietWeight }
  return {
    key,
    options: scene => [quiet, ...items.filter(item => item.when(scene))],
    values: item => ({ [key]: item.id, ...item.effects }),
  }
}

export const natureLayers = [
  { options: climateOptions, values: (air, scene) => localClimate(scene, air) },
  {
    key: 'moonPhase',
    options: (scene, mod) => moonPhases(scene, mod).map(id => ({ id, weight: 1 })),
    values: ({ id }) => ({ moonPhase: id, fullMoon: id === 'full' }),
  },
  optionalLayer('skyEvent', skyEvents, 1.6),
  optionalLayer('waterside', vegetation, 2),
  optionalLayer('life', wildlife, 1.5),
]

export function pickWeighted(choices, seed) {
  let roll = visualRand(seed, 0, choices.reduce((sum, option) => sum + option.weight, 0))
  for (const option of choices) {
    roll -= option.weight
    if (roll < 0) return option
  }
  return choices.at(-1)
}

export function withNature(scene, mod) {
  // 从本局风景的种子派生，增加景物不会改变后续对局的天气、彩头或计分。
  const seed = { visualSeed: scene.visualSeed ^ 0x75aa512 }
  const local = { ...scene }
  for (const layer of natureLayers) {
    const item = pickWeighted(layer.options(local, mod), seed)
    Object.assign(local, layer.values(item, local))
  }
  return local
}
