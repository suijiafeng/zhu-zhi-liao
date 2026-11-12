import { clamp } from '../utils.js'
import { mixColor } from './color.js'
import { homeEnvironment } from '../environment/home.js'
import { createSky, celestialPosition } from './sky.js'
import { drawHaze, drawWeather } from './weather.js'
import { drawVillage, drawWillows } from './village.js'
import { drawRiver } from './river.js'
import { dockLayout, drawDock } from './dock.js'
import { winterCover } from './foliage.js'
import { drawWaterFeatures } from './vegetation.js'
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
  const { w, h, darkness, rain, hail, fog, birds = 4, shelter } = scene
  if (shelter >= 1) return
  const warmth = 1 - winterCover(scene)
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
    const flee = scene.returning ? 0 : clamp((shelter - i * .035) * 1.25, 0, 1)
    const flap = Math.max(scare, flee, Math.sin(t * 2.6 - i * .7))
    const scale = .62 + .14 * i
    const x = w * (1.03 - 1.06 * p - 1.12 * flee)
    const y = h * ((portrait ? .365 : .32) - .17 * flee) + 40 * Math.sin(p * 6.3) - i * 20 + Math.sin(phase) * 2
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
  // 对局稍微抬高水岸，让倒影和速度弧之间留出一片水面。
  const tall = clamp(h / w - 1, 0, 1)
  const shore = Math.round(h * (view?.quiet ? .761 + .048 * tall : .766 + .055 * tall))
  ctx.setTransform(unit, 0, 0, unit, 0, 0)
  const scene = { w, h, shore, dock: dockLayout(w, h, shore), eaves: [] }
  const sky = createSky(ctx, scene)
  const village = villagePainter(ctx, scene)
  const wildlife = createWildlife(scene)
  return (t, game) => {
    const mod = game?.mod
    Object.assign(scene, game?.environment ?? homeEnvironment(t))
    scene.quiet = view?.quiet ?? (!!game && game.mode !== 'leisure')
    scene.titleScreen = !game
    scene.weatherTick = game?.tick ?? t * 60
    if (!game) view?.light?.(scene.darkness)
    if (!game && scene.skyEvent === 'rainbow') scene.detailAlpha *= .25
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
    if (!scene.quiet) swallows(ctx, scene, t)
    village()
    drawHaze(ctx, scene, t)
    drawShoreAir(ctx, scene, t)
    drawWillows(ctx, scene, t, wind)
    if (scene.quiet) {
      // 让薄雾进入倒影，夜间只保留一层很淡的蓝灰色。
      ctx.save()
      const mist = ctx.createLinearGradient(0, shore - 330, 0, shore)
      const tint = mixColor('#ffedcd', '#8da8ce', scene.darkness)
      mist.addColorStop(0, tint + '00')
      mist.addColorStop(.72, tint + '43')
      mist.addColorStop(1, tint + '57')
      ctx.globalAlpha = (1 - .7 * scene.darkness) * (1 - .7 * scene.fog)
      ctx.fillStyle = mist
      ctx.fillRect(0, shore - 330, w, 330)
      ctx.restore()
    }
    drawRiver(ctx, scene, t, wind)
    drawWaterAir(ctx, scene, t)
    // 近岸动物依赖栈桥和荷叶的位置，与栖息地一起显隐。
    if (!scene.quiet) wildlife.water(ctx, t)
    drawWaterFeatures(ctx, scene, t)
    if (!scene.quiet) {
      drawFallingLeaves(ctx, scene, t, wind)
      drawDock(ctx, scene, t, wind, alert)
      wildlife.near(ctx, t, wind)
      drawCanopy(ctx, scene, t, wind)
    }
    drawWeather(ctx, scene, t)
  }
}
