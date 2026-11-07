import { koi, frog, turtle } from './wildlife/water.js'
import { butterfly, dragonfly, traceInsect } from './wildlife/insects.js'
import { egret, geese, bat, sparrow, swallow } from './wildlife/birds.js'

// water 在码头后，near 在码头前。会飞过天空的来客会替代远处的燕群。
const visitors = {
  koi: { water: koi },
  turtle: { water: turtle },
  frog: { near: frog },
  butterfly: { prepare: traceInsect, near: butterfly },
  dragonfly: { prepare: traceInsect, near: dragonfly },
  egret: { water: egret, sky: true },
  geese: { near: geese, sky: true },
  bat: { near: bat, sky: true },
  sparrow: { near: sparrow, sky: true },
  swallow: { near: swallow, sky: true },
}
export const hasSkyBirds = id => !!visitors[id]?.sky

// 只跟踪当前来客。状态随画布创建，与物理模拟、音频和事件抽取隔离。
export function createWildlife(scene) {
  let lastTime = 0, visitor, state
  function draw(paint, ctx, t, wind) {
    if (!paint || scene.lifeAlpha === 0) return
    ctx.save()
    ctx.globalAlpha *= scene.lifeAlpha ?? 1
    ctx.lineJoin = ctx.lineCap = 'round'
    paint(ctx, scene, t, state, wind)
    ctx.restore()
  }

  return {
    water(ctx, t) {
      scene.prey = null
      const { life, motion } = scene
      if (visitor !== visitors[life]) {
        visitor = visitors[life]
        state = { alarm: 10, scare: 0, approach: 0, dt: 0, arrival: t, home: motion.tipX == null }
        lastTime = t
      }
      if (!visitor) return
      state.dt = Math.max(0, t - lastTime)
      // 每次惊动只触发一次。换季轮到同一来客时，从它自己的登场动作开始。
      state.alarm = motion.scare > state.scare ? (1 - motion.scare) * 1.6 : state.alarm + state.dt
      state.scare = motion.scare
      lastTime = t
      const age = t - state.arrival
      visitor.prepare?.(scene, age, state)
      draw(visitor.water, ctx, age)
    },
    near(ctx, t, wind) {
      if (visitor) draw(visitor.near, ctx, t - state.arrival, wind)
    },
  }
}
