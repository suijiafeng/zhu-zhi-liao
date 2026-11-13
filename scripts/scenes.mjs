import { MODS } from '../src/game/scenarios.js'
import { sceneOptions, baseEnvironment } from '../src/game/environment.js'
import { detailLayers, natureLayers } from '../src/game/environment/nature.js'
import { waterOptions } from '../src/game/environment/water.js'
import { scenicOptions } from '../src/game/environment/almanac.js'
import { moonOnNight } from '../src/game/environment/astronomy.js'
import { climateOptions, localClimate } from '../src/game/environment/climate.js'
import { seasonOrder } from '../src/game/environment/seasons.js'
import { periods } from '../src/game/environment/time.js'
import { scenicMoon } from '../src/game/environment/year.js'

// 只在离线统计、预览和测试中展开全部分支。游戏开局每层只抽一次。
function* expand(scene, mod, layers, index = 0) {
  const layer = layers[index]
  if (!layer) {
    yield scene
    return
  }
  for (const option of layer.options(scene, mod)) {
    if (option.weight > 0) yield* expand({ ...scene, ...layer.values(option, scene) }, mod, layers, index + 1)
  }
}

export function* allScenes(mods = MODS) {
  for (const mod of mods) {
    if (mod.w <= 0) continue
    for (const choice of sceneOptions(mod.id)) {
      if (choice.weight <= 0) continue
      for (const water of waterOptions(mod.id, choice.weather)) {
        const scene = baseEnvironment(choice, water)
        yield* expand(scene, mod, natureLayers)
      }
    }
  }
}

// 比较候选条件，不把一年实际抽中的样本数当作候选总数。
// 春天选花开且已能飘柳絮的日子，冬天取有积雪的日子，允许雨后气候。
function* scenicScenes() {
  const phases = new Set(Array.from({ length: 60 }, (_, n) => moonOnNight(n).moonPhase))
  for (const season of seasonOrder) {
    for (const period of Object.keys(periods)) {
      for (const { weather, waters, weight } of scenicOptions(season, period)) {
        if (!weight) continue
        for (const waterId of waters) {
          const base = baseEnvironment({ season, period, weather }, waterId)
          const moons = new Set([...phases].map(phase => scenicMoon(base, phase)))
          for (const moonPhase of moons) {
            for (const air of climateOptions(base)) {
              const scene = {
                ...base, ...localClimate(base, air), moonPhase, fullMoon: moonPhase === 'full',
                plantSeed: 1, seasonProgress: .4, snowCover: season === 'winter' ? .6 : 0,
              }
              yield* expand(scene, {}, detailLayers)
            }
          }
        }
      }
    }
  }
}

export function countScenes() {
  const keys = ['season', 'period', 'weather', 'waterId', ...natureLayers.map(l => l.key).filter(Boolean)]
  const counts = new Map(keys.map(key => [key, new Set()]))
  for (const scene of allScenes()) {
    let id = ''
    for (const key of keys) {
      id += '/' + (scene[key] ?? '-')
      counts.get(key).add(id)
    }
  }
  const totals = Object.fromEntries([...counts].map(([key, values]) => [key, values.size]))
  const missing = counts.get(keys.at(-1))
  for (const scene of scenicScenes()) missing.delete('/' + keys.map(key => scene[key] ?? '-').join('/'))
  return { totals, missing }
}
