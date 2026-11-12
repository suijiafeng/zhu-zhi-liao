import { bankStage } from '../environment/vegetation.js'
import { drawVillage } from './village.js'

// 只缓存不动的建筑、山体等路径，留出透明天空与桥洞。低内存时直接绘制。
function villageLayer(ctx, scene) {
  const { w, h, shore } = scene
  const top = Math.max(0, shore - 320)
  const layer = document.createElement('canvas')
  layer.width = ctx.canvas.width
  layer.height = Math.ceil((shore - top) * ctx.canvas.height / h)
  const ink = layer.getContext('2d')
  if (!ink) return () => drawVillage(ctx, scene)
  ink.scale(layer.width / w, layer.height / (shore - top))
  ink.translate(0, -top)
  drawVillage(ink, scene)
  return () => ctx.drawImage(layer, 0, top, w, shore - top)
}

// 昼夜交接时叠绘两张岸景，换季只发生在深夜，同一时刻至多保留两张。
export function villagePainter(ctx, scene) {
  const cache = new Map()
  function paint(season, night) {
    const stage = bankStage(scene, season, night)
    const key = season + '-' + stage + (night ? '-night' : '-day')
    let layer = cache.get(key)
    if (layer) {
      // 让刚用过的那张留到下一帧，换季时先淘汰白天的岸景。
      cache.delete(key)
    } else {
      if (cache.size === 2) cache.delete(cache.keys().next().value)
      layer = villageLayer(ctx, { ...scene, season, night, stage })
    }
    cache.set(key, layer)
    layer()
  }
  return () => {
    const { season, nextSeason, darkness, seasonMix } = scene
    paint(season, darkness === 1)
    const fade = seasonMix || darkness
    if (fade > 0 && fade < 1) {
      ctx.save()
      ctx.globalAlpha = fade
      paint(seasonMix ? nextSeason : season, true)
      ctx.restore()
    }
  }
}
