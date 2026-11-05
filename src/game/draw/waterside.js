import { clamp } from '../utils.js'
import { createSky } from './sky.js'
import { drawVillage, drawWillows } from './village.js'
import { drawRiver } from './river.js'
import { drawDock } from './dock.js'
import { drawCanopy, drawFallingLeaves } from './canopy.js'

function swallow(ctx, wing, night) {
  const ink = night ? '#13213b' : '#263f50'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = night ? '#e0c598' : '#ebfff3'
  ctx.lineWidth = .8
  ctx.fillStyle = ink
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

function swallows(ctx, w, h, t, night) {
  const portrait = h > w
  const journey = (t / 18 + .23) % 1
  for (let i = 0; i < 4; i++) {
    const p = journey * 1.55 - i * (portrait ? .052 : .035)
    if (p < 0 || p > 1) continue
    const phase = t * 16 + i * 2
    const flap = Math.max(0, Math.sin(t * 2.6 - i * .7))
    const scale = .62 + .14 * i
    const x = w * (1.03 - 1.06 * p)
    const y = h * (portrait ? .365 : .32) + 40 * Math.sin(p * 6.3) - i * 20 + Math.sin(phase) * 2
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-.19 * Math.cos(p * 6.3))
    ctx.scale(scale, scale)
    ctx.globalAlpha = Math.min(1, p * 7, (1 - p) * 7)
    swallow(ctx, -.57 + flap * .97 * Math.cos(phase), night)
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

export function createWaterside(ctx, night) {
  const { width, height } = ctx.canvas
  const unit = Math.min(width / 850, height / 1000)
  const w = width / unit
  const h = height / unit
  // 长屏上给主匾下方的屋檐留出位置，旋转屏幕时保持同一条水岸。
  const shore = Math.round(h * (.766 + .055 * clamp(h / w - 1, 0, 1)))
  ctx.setTransform(unit, 0, 0, unit, 0, 0)
  const scene = { w, h, shore, night }
  const sky = createSky(ctx, scene)
  const village = villageLayer(ctx, scene)
  return (t, game) => {
    const mod = game?.mod
    const rain = mod?.particle?.kind === 'rain'
    const storm = mod?.id === 'wind' || mod?.thunder || rain
    const gust = game?.event?.type === 'gust' ? game.event.t : 0
    // 一阵风从左岸传向右岸，起风和回弹都留出过渡时间。
    const wind = x => {
      const phase = t - x / 480
      const sway = .36 * Math.sin(phase * 1.6) + .21 * Math.sin(phase * 2.74 + 1) + .09 * Math.cos(phase * 4.3)
      const age = 150 - gust - x / w * 22
      const rush = clamp(Math.min(age / 13, (82 - age) / 29), 0, 1)
      return clamp((storm ? .36 + sway * 1.28 : .1 + sway) + rush * .94, -1, 1)
    }
    const alert = game?.flight ? 1 : Math.min(1, (game?.speed ?? 0) / .35)
    sky(t, mod)
    swallows(ctx, w, h, t, night)
    village()
    drawWillows(ctx, scene, t, wind)
    drawRiver(ctx, scene, t, wind, rain, mod?.id)
    drawFallingLeaves(ctx, scene, t, wind)
    drawDock(ctx, scene, t, wind, alert)
    drawCanopy(ctx, scene, t, wind)
  }
}
