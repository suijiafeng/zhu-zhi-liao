import { roundRect } from './paths.js'
import { clamp } from '../utils.js'

// 用同一块圆形底衬区分对局提示和远岸人物。落脚点在 y=0，木托内显示进度。
export function visitorBadge(ctx, x, y, fraction, color, lift = 0) {
  ctx.save()
  ctx.translate(x, y)
  const opacity = ctx.globalAlpha
  ctx.globalAlpha *= 1 - lift
  ctx.beginPath()
  ctx.arc(0, -24, 42, 0, Math.PI * 2)
  ctx.fillStyle = '#113b4f9c'
  ctx.fill()
  ctx.strokeStyle = '#ffedbbd9'
  ctx.lineWidth = 1.4
  ctx.stroke()
  roundRect(ctx, -35, -1, 70, 5, 2.5)
  ctx.fillStyle = '#e8b465'
  ctx.fill()
  ctx.strokeStyle = '#5d3427'
  ctx.stroke()
  if (fraction > 0) ctx.globalAlpha = opacity
  roundRect(ctx, -23, 6, 46, 6, 3)
  ctx.fillStyle = '#271909'
  ctx.fill()
  ctx.strokeStyle = '#ffe7ab'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.clip()
  ctx.fillStyle = color
  ctx.fillRect(-23, 6, 46 * clamp(fraction, 0, 1), 6)
  ctx.restore()
}
