// 栈桥积雪和燕群出没使用同一段换季时间。
export function winterCover({ season, nextSeason, seasonMix = 0 }) {
  return (season === 'winter' ? 1 - seasonMix : 0) + (nextSeason === 'winter' ? seasonMix : 0)
}

// 换季时分层叠画枝叶和荷塘，栈桥和猫各画一次。
export function drawSeasonLayers(ctx, { season, nextSeason, seasonMix = 0, seasonProgress = .5 }, draw) {
  if (!nextSeason || !seasonMix || season === nextSeason) {
    draw(season, seasonProgress)
    return
  }
  const alpha = ctx.globalAlpha
  if (seasonMix < 1) {
    ctx.globalAlpha = alpha * (1 - seasonMix)
    draw(season, seasonProgress)
  }
  ctx.globalAlpha = alpha * seasonMix
  draw(nextSeason, 0)
  ctx.globalAlpha = alpha
}

// 木枝沿法线逐渐收细，分杈处共用端点。
export function branchPainter(ctx, bark, rim) {
  return function limb(x, y, u, v, dx, dy, width) {
    const r = width / (2 * Math.max(1, Math.hypot(dx - x, dy - y)))
    const nx = (y - dy) * r, ny = (dx - x) * r
    ctx.beginPath()
    ctx.moveTo(x - nx, y - ny)
    ctx.quadraticCurveTo(u - nx, v - ny, dx - nx * .45, dy - ny * .45)
    ctx.lineTo(dx + nx * .45, dy + ny * .45)
    ctx.quadraticCurveTo(u + nx * .74, v + ny * .74, x + nx, y + ny)
    ctx.fillStyle = bark
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(x - nx * .54, y - ny * .54)
    ctx.quadraticCurveTo(u, v, dx, dy)
    ctx.strokeStyle = bark
    ctx.lineWidth = width * .43
    ctx.stroke()
    ctx.strokeStyle = rim
    ctx.lineWidth = width * .12
    ctx.stroke()
  }
}
