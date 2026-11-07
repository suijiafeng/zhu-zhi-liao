import { clamp } from '../utils.js'
import { homeEnvironment } from '../environment/home.js'
import { createSky, celestialPosition } from './sky.js'
import { drawHaze, drawWeather } from './weather.js'
import { drawVillage, drawWillows } from './village.js'
import { drawRiver } from './river.js'
import { dockLayout, drawDock } from './dock.js'
import { drawCanopy, drawFallingLeaves } from './canopy.js'
import { drawShoreAir, drawWaterAir } from './atmosphere.js'
import { createWildlife, hasSkyBirds } from './wildlife.js'
import { projectReactions } from './reactions.js'

function swallow(ctx, wing) {
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#ebfff3'
  ctx.lineWidth = .8
  ctx.fillStyle = '#263f50'
  // 远翼略晚收拢，翼尖比翼根多弯一段。
  for (const side of [-1, 1]) {
    const lift = wing * (side === 1 ? 19 : 13) - 3
    const reach = side === 1 ? 19 : 10
    ctx.beginPath()
    ctx.moveTo(-7, 0)
    ctx.quadraticCurveTo(-5, lift * .9, reach, lift)
    ctx.quadraticCurveTo(6, lift * .72, 3, 2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(-17, 1)
  ctx.quadraticCurveTo(-11, -6, -3, -2)
  ctx.quadraticCurveTo(5, 1, 21, -5)
  ctx.lineTo(9, 2)
  ctx.lineTo(21, 8)
  ctx.quadraticCurveTo(3, 5, -5, 4)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#f9edd1'
  ctx.beginPath()
  ctx.ellipse(-3, 2, 7, 2, .22, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d56b39'
  ctx.fillRect(-12, .5, 3, 2.2)
}

function swallows(ctx, scene, t) {
  const { w, h, darkness, rain, hail, fog, birds = 4, season, nextSeason, seasonMix } = scene
  const warmth = season === 'winter' ? seasonMix : nextSeason === 'winter' ? 1 - seasonMix : 1
  const scare = scene.motion.scare
  const flock = hasSkyBirds(scene.life) ? 1 - (scene.lifeAlpha ?? 1) : 1
  const visible = warmth * (1 - darkness) * (1 - Math.max(rain, hail, fog)) * flock
  if (visible < .01) return
  const portrait = h > w
  const journey = (t / 18 + .23) % 1
  for (let i = 0; i < birds; i++) {
    const p = journey * 1.55 - i * (portrait ? .052 : .035)
    if (p < 0 || p > 1) continue
    const phase = t * 16 + i * 2
    const flap = Math.max(scare, Math.sin(t * 2.6 - i * .7))
    const scale = .62 + .14 * i
    const x = w * (1.03 - 1.06 * p)
    const y = h * (portrait ? .365 : .32) + 40 * Math.sin(p * 6.3) - i * 20 + Math.sin(phase) * 2
    ctx.save()
    const lift = Math.sin(Math.PI * (1 - scare) ** .45)
    ctx.translate(x - lift * (30 + i * 18), y - lift * (45 + i * 22))
    ctx.rotate(-.19 * Math.cos(p * 6.3))
    ctx.scale(scale, scale)
    ctx.globalAlpha = visible * Math.min(1, p * 7, (1 - p) * 7)
    swallow(ctx, -.57 + flap * .97 * Math.cos(phase))
    ctx.restore()
  }
}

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
function villagePainter(ctx, scene) {
  const cache = new Map()
  function paint(season, night) {
    const key = season + (night ? '-night' : '-day')
    let layer = cache.get(key)
    if (layer) {
      // 让刚用过的那张留到下一帧，换季时先淘汰白天的岸景。
      cache.delete(key)
    } else {
      if (cache.size === 2) cache.delete(cache.keys().next().value)
      layer = villageLayer(ctx, { ...scene, season, night })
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

export function createWaterside(ctx, view) {
  const { width, height } = ctx.canvas
  const unit = Math.min(width / 850, height / 1000)
  const w = width / unit
  const h = height / unit
  // 长屏上给主匾下方的屋檐留出位置，旋转屏幕时保持同一条水岸。
  const shore = Math.round(h * (.766 + .055 * clamp(h / w - 1, 0, 1)))
  ctx.setTransform(unit, 0, 0, unit, 0, 0)
  const scene = { w, h, shore, dock: dockLayout(w, h, shore), eaves: [] }
  const sky = createSky(ctx, scene)
  const village = villagePainter(ctx, scene)
  const wildlife = createWildlife(scene)
  return (t, game) => {
    const mod = game?.mod
    Object.assign(scene, game?.environment ?? homeEnvironment(t))
    scene.sun = celestialPosition(scene)
    scene.motion = projectReactions(game, t, scene, view)
    const { windStrength } = scene
    const gust = game?.event?.type === 'gust' ? game.event.t : 0
    // 一阵风从左岸传向右岸，起风和回弹都留出过渡时间。
    const wind = x => {
      const phase = t - x / 480
      const sway = .36 * Math.sin(phase * 1.6) + .21 * Math.sin(phase * 2.74 + 1) + .09 * Math.cos(phase * 4.3)
      const age = 150 - gust - x / w * 22
      const rush = clamp(Math.min(age / 13, (82 - age) / 29), 0, 1)
      return clamp(.05 + windStrength * .4 + sway * (.85 + .65 * windStrength) + rush * .94, -1, 1)
    }
    const alert = game?.flight ? 1 : Math.min(1, (game?.speed ?? 0) / .35)
    sky(t, mod)
    swallows(ctx, scene, t)
    village()
    drawHaze(ctx, scene, t)
    drawShoreAir(ctx, scene, t)
    drawWillows(ctx, scene, t, wind)
    drawRiver(ctx, scene, t, wind)
    drawWaterAir(ctx, scene, t)
    wildlife.water(ctx, t)
    drawFallingLeaves(ctx, scene, t, wind)
    drawDock(ctx, scene, t, wind, alert)
    wildlife.near(ctx, t, wind)
    drawCanopy(ctx, scene, t, wind)
    drawWeather(ctx, scene, t)
  }
}
