import { swallow } from './wildlife/birds.js'

// 巢在倒影之前画，取泥的燕子在水面之后画，喙尖落水和捡起鸭羽才看得清。
export function drawNestRepair(ctx, scene, t) {
  const repair = scene.nest?.storm
  if (!repair?.flight) return
  ctx.save()
  ctx.lineJoin = ctx.lineCap = 'round'
  ctx.globalAlpha *= repair.flight
  swallow(ctx, { ...scene, lifeProgress: repair.progress }, t, { alarm: 10 })
  ctx.restore()
}
