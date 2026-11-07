import { MODS } from '../src/game/scenarios.js'
import { sceneOptions, baseEnvironment } from '../src/game/environment.js'
import { natureLayers } from '../src/game/environment/nature.js'
import { waterOptions } from '../src/game/environment/water.js'

// 只在离线统计、预览和测试中展开全部分支。游戏开局每层只抽一次。
function* expand(scene, mod, index) {
  const layer = natureLayers[index]
  if (!layer) {
    yield scene
    return
  }
  for (const option of layer.options(scene, mod)) {
    if (option.weight > 0) yield* expand({ ...scene, ...layer.values(option, scene) }, mod, index + 1)
  }
}

export function* allScenes(mods = MODS) {
  for (const mod of mods) {
    if (mod.w <= 0) continue
    for (const choice of sceneOptions(mod.id)) {
      if (choice.weight <= 0) continue
      for (const water of waterOptions(mod.id, choice.weather)) {
        const scene = baseEnvironment(choice, water)
        yield* expand(scene, mod, 0)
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
  return Object.fromEntries([...counts].map(([key, values]) => [key, values.size]))
}
