import { bankYear, peachHistory } from '../environment/bankHistory.js'
import { bankStages } from '../environment/vegetation.js'
import { previewSeconds, seasonLength } from '../environment/seasons.js'
import { mixPalette } from './color.js'
import { drawStormBranch } from './peach.js'
import { drawVillageSplit, foliageBySeason, peachPosition } from './village.js'
import { drawValleyMistRibbons } from './visualPolish.js'

// 日夜、季节和树木可能同时处在交接中。每张岸景的权重之和始终为一。
export function villageLayers(scene) {
  const { season, nextSeason, darkness, seasonMix = 0 } = scene
  const layers = []
  function add(key, weight) {
    if (!weight) return
    const yearIndex = bankYear(scene, key)
    const peach = yearIndex == null ? null : peachHistory(scene.worldSeed, yearIndex, scene.worldDay)
    for (const [stage, amount] of bankStages(scene, key)) {
      if (!amount) continue
      if (darkness < 1) layers.push({ season: key, stage, yearIndex, peach, night: false, alpha: weight * amount * (1 - darkness) })
      if (darkness > 0) layers.push({ season: key, stage, yearIndex, peach, night: true, alpha: weight * amount * darkness })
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
  function layerFor({ season, stage, night, yearIndex, peach }, part) {
    const key = [part, season, stage, night, scene.worldSeed, yearIndex].join('/')
    if (!cache.has(key)) {
      const ink = surface()
      if (!ink) return
      ink.scale(width / w, height / (shore - top))
      ink.translate(0, -top)
      drawVillageSplit(ink, { ...scene, season, night, stage, yearIndex, peach }, part)
      cache.set(key, ink.canvas)
    }
    const layer = cache.get(key)
    cache.delete(key)
    cache.set(key, layer)
    return layer
  }
  function paint(frames, part) {
    const layers = frames.map(frame => layerFor(frame, part))
    // 平日保留远山与近岸各两张，便于昼夜轮换；交接结束后释放多余缓存。
    while (cache.size > Math.max(4, frames.length * 2)) cache.delete(cache.keys().next().value)
    if (frames.length > 1) blend ??= surface()
    if (layers.includes(undefined) || (frames.length > 1 && !blend)) {
      drawVillageSplit(ctx, { ...scene, ...frames.reduce((a, b) => a.alpha > b.alpha ? a : b) }, part)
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

  return (t = 0) => {
    const frames = villageLayers(scene)
    paint(frames, 'far')
    drawValleyMistRibbons(ctx, scene, t)
    paint(frames, 'near')
    // 只把受风的低枝移出当年夏景的缓存。折断时刻相同，落地动作按各自的播放速度展开。
    const summer = frames.find(frame => frame.season === 'summer' && frame.peach?.stormDay != null)
    if (!summer) return
    const speed = scene.dayOfYear == null ? previewSeconds / seasonLength('summer') : 24
    const age = ((scene.previewDay ?? scene.worldDay) - summer.peach.stormDay) * speed
    const mix = scene.seasonMix ?? 0
    const weight = scene.season === 'summer' ? 1 - mix : mix
    const { day, night } = foliageBySeason.summer
    ctx.save()
    ctx.globalAlpha *= weight
    drawStormBranch(ctx, peachPosition(scene), age, mixPalette(day, night, scene.darkness), scene)
    ctx.restore()
  }
}
