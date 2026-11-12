import { clamp } from '../../utils.js'
import { winterCover } from '../foliage.js'
import { depthScale, airFade } from '../perspective.js'

function swallow(ctx, wing) {
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#bccdd554'
  ctx.lineWidth = .8
  ctx.fillStyle = '#344d60'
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

export function drawFlock(ctx, scene, t, flock) {
  const { w, h, darkness, rain, hail, fog, birds = 4, shelter } = scene
  if (shelter >= 1) return
  const warmth = 1 - winterCover(scene)
  const scare = scene.motion.scare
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
    // 整群燕子沿同一条弧线接近河心，再向远岸飞去。
    const depth = .14 + .26 * Math.sin(p * Math.PI) + .035 * i
    const scale = depthScale(scene, depth) * .86
    const x = w * (1.03 - 1.06 * p - 1.12 * flee)
    const y = h * ((portrait ? .365 : .32) - .17 * flee) + 32 * Math.sin(p * 6.3) - i * 13 + Math.sin(phase) * 3 * scale
    ctx.save()
    const lift = Math.sin(Math.PI * (1 - scare) ** .45)
    ctx.translate(x - lift * (30 + i * 18), y - lift * (45 + i * 22))
    ctx.rotate(-.19 * Math.cos(p * 6.3))
    ctx.scale(scale, scale)
    ctx.globalAlpha = visible * airFade(scene, depth) * Math.min(1, p * 7, (1 - p) * 7)
    swallow(ctx, -.57 + flap * .97 * Math.cos(phase))
    ctx.restore()
  }
}
