import { visualRand } from '../utils.js'
import { ease } from './time.js'
import { atmosphere } from './atmosphere.js'
import { astronomy, moonOptions } from './astronomy.js'
import { boatOptions } from './water.js'
import { vegetation } from './vegetation.js'
import { wildlife } from './wildlife.js'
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
    const item = pickWeighted(layer.options(local, mod), seed)
    if (layer.key) picked[layer.key] = item
    Object.assign(local, layer.values(item, local))
  }
  return { local, picked }
}

export function withNature(scene, mod) {
  return sample(scene, mod, natureLayers).local
}

// 逐日观景和对局复用同一份候选表。每个时段抽取一次，期间只更新光照、避雨和淡入淡出。
export function pickDetails(scene) {
  const { picked } = sample(scene, {}, detailLayers)
  const ids = Object.fromEntries(detailLayers.map(({ key }) => [key, picked[key].id]))
  const { skyEvent, life, boat } = picked
  return (light, weather, age, duration) => {
    const alpha = ease(Math.min(age, duration - age) / (duration * .23))
    const calm = (1 - weather.shelter) * alpha
    const skyAlpha = alpha * (skyEvent.visibility?.(light) ?? 1)
    const lifeAlpha = calm * (life.visibility?.(light) ?? 1)
    return {
      ...ids, detailAlpha: alpha, skyAlpha, skyAge: age,
      // 短时段内也能看见衔泥、捕鱼等动作，云和河面始终沿用全局时钟。
      skyProgress: age / duration,
      rain: Math.max(weather.rain, (skyEvent.effects?.rain ?? 0) * skyAlpha),
      life: lifeAlpha ? life.id : null, lifeAge: age + Math.max(0, (life.peak ?? 0) - duration / 2), lifeAlpha,
      boat: calm ? boat.id : null, boatAge: age, boatAlpha: calm,
    }
  }
}
