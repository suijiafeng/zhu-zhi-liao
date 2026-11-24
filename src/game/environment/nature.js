import { visualRand } from '../utils.js'
import { atmosphere } from './atmosphere.js'
import { astronomy, moonOptions } from './astronomy.js'
import { boatOptions } from './water.js'
import { vegetation } from './vegetation.js'
import { wildlife } from './wildlife.js'
import { pondWater } from './pond.js'
import { climateOptions, localClimate } from './climate.js'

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

export const detailLayers = [
  optionalLayer('skyEvent', skyEvents, 1.6),
  optionalLayer('waterside', vegetation, 2),
  optionalLayer('life', wildlife, 1.5),
  { key: 'boat', options: boatOptions, values: ({ id }) => ({ boat: id }) },
]

export const natureLayers = [
  { options: climateOptions, values: (air, scene) => localClimate(scene, air) },
  {
    key: 'moonPhase',
    options: (scene, mod) => moonOptions(scene, mod).map(id => ({ id, weight: 1 })),
    values: ({ id }) => ({ moonPhase: id, fullMoon: id === 'full' }),
  },
  ...detailLayers,
]

export function pickWeighted(choices, seed) {
  let roll = visualRand(seed, 0, choices.reduce((sum, option) => sum + option.weight, 0))
  for (const option of choices) {
    roll -= option.weight
    if (roll < 0) return option
  }
  return choices.at(-1)
}

function sample(scene, mod, layers) {
  // 从本局风景的种子派生，增加景物不会改变后续对局的天气、彩头或计分。
  const seed = { visualSeed: scene.visualSeed ^ 0x75aa512 }
  const local = { ...scene }
  const picked = {}
  for (const layer of layers) {
    let choices = layer.options(local, mod)
    // 对局的水位整局固定。低水只提高适宜栖息时的捕鱼机会，不额外消耗随机数。
    if (layer.key === 'life' && local.dayIndex == null && pondWater(local).drop > .8) {
      choices = choices.map(v => v.id === 'egret' ? { ...v, weight: v.weight * 3 } : v)
    }
    const item = pickWeighted(choices, seed)
    if (layer.key) picked[layer.key] = item
    Object.assign(local, layer.values(item, local))
  }
  return { local, picked }
}

export function withNature(scene, mod) {
  return sample(scene, mod, natureLayers).local
}

// 逐日观景和对局复用同一份候选表。保留选中来客的条件，供相邻时段判断能否停留。
export function pickDetails(scene) {
  return sample(scene, {}, detailLayers)
}
