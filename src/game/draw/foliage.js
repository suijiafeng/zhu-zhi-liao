// 换季时只叠画发生形态变化的枝叶和荷塘，灯笼、栈桥和猫各画一次。
export function drawSeasonLayers(ctx, { season, nextSeason, seasonMix = 0 }, draw) {
  if (!nextSeason || !seasonMix || season === nextSeason) {
    draw(season)
    return
  }
  const alpha = ctx.globalAlpha
  if (seasonMix < 1) {
    ctx.globalAlpha = alpha * (1 - seasonMix)
    draw(season)
  }
  ctx.globalAlpha = alpha * seasonMix
  draw(nextSeason)
  ctx.globalAlpha = alpha
}
