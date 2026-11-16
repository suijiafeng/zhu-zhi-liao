import { bankYear } from '../environment/bankHistory.js'
import { bankStages } from '../environment/vegetation.js'
import { drawVillage } from './village.js'

// 日夜、季节和树木可能同时处在交接中。每张岸景的权重之和始终为一。
export function villageLayers(scene) {
  const { season, nextSeason, darkness, seasonMix = 0 } = scene
  const layers = []
  function add(key, weight) {
    if (!weight) return
    const yearIndex = bankYear(scene, key)
    for (const [stage, amount] of bankStages(scene, key)) {
      if (!amount) continue
      if (darkness < 1) layers.push({ season: key, stage, yearIndex, night: false, alpha: weight * amount * (1 - darkness) })
      if (darkness > 0) layers.push({ season: key, stage, yearIndex, night: true, alpha: weight * amount * darkness })
    }
  }
  add(season, 1 - seasonMix)
  add(nextSeason, seasonMix)
  return layers
}

export function villagePainter(ctx, scene) {
  const { w, h, shore } = scene
  const top = Math.max(0, shore - 320)
  const width = ctx.canvas.width
  const height = Math.ceil((shore - top) * ctx.canvas.height / h)
  const cache = new Map()
  let blend
  function surface() {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    return canvas.getContext('2d')
  }
  function layerFor({ season, stage, night, yearIndex }) {
    const key = [season, stage, night, scene.worldSeed, yearIndex].join('/')
    if (!cache.has(key)) {
      const ink = surface()
      if (!ink) return
      ink.scale(width / w, height / (shore - top))
      ink.translate(0, -top)
      drawVillage(ink, { ...scene, season, night, stage, yearIndex })
      cache.set(key, ink.canvas)
    }
    const layer = cache.get(key)
    cache.delete(key)
    cache.set(key, layer)
    return layer
  }
  return () => {
    const frames = villageLayers(scene)
    const layers = frames.map(layerFor)
    // 平日保留两张便于昼夜轮换。交接结束后释放额外的树色和积雪层。
    while (cache.size > Math.max(2, frames.length)) cache.delete(cache.keys().next().value)
    if (frames.length > 1) blend ??= surface()
    if (layers.includes(undefined) || (frames.length > 1 && !blend)) {
      drawVillage(ctx, { ...scene, ...frames.reduce((a, b) => a.alpha > b.alpha ? a : b) })
      return
    }
    if (frames.length === 1) {
      ctx.drawImage(layers[0], 0, top, w, shore - top)
      return
    }
    // 在透明小画布上加权，旧叶消失的位置会逐渐透出天空。倒影直接采样混好的岸景。
    blend.clearRect(0, 0, width, height)
    blend.globalCompositeOperation = 'lighter'
    for (const [i, layer] of layers.entries()) {
      blend.globalAlpha = frames[i].alpha
      blend.drawImage(layer, 0, 0)
    }
    ctx.drawImage(blend.canvas, 0, top, w, shore - top)
  }
}
