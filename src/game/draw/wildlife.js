import { drawFlock } from './wildlife/flock.js'
import { ease } from '../environment/time.js'
import { ducks, prepareStormDucks } from './wildlife/ducks.js'
import { koi, frog, turtle } from './wildlife/water.js'
import { butterfly, dragonfly, traceInsect } from './wildlife/insects.js'
import { egret, geese, bat, sparrow, swallow } from './wildlife/birds.js'
import { kingfisher } from './wildlife/kingfisher.js'
import { magpie } from './wildlife/magpie.js'
import { otter } from './wildlife/otter.js'

// crossing 与渡船按水线交错，water 在码头后，near 在码头前。
const visitors = {
  ducks: { crossing: ducks },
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
  kingfisher: { water: kingfisher, sky: true },
  magpie: { near: magpie, sky: true },
  otter: { water: otter },
}

// 只跟踪当前来客。状态随画布创建，与物理模拟、音频和事件抽取隔离。
export function createWildlife(scene) {
  let lastTime = 0, visitor, state
  function draw(paint, ctx, t, wind, frame = scene) {
    if (!paint || frame.lifeAlpha === 0) return
    ctx.save()
    ctx.globalAlpha *= frame.lifeAlpha ?? 1
    ctx.lineJoin = ctx.lineCap = 'round'
    paint(ctx, frame, t, state, wind)
    ctx.restore()
  }

  return {
    sky(ctx, t) {
      const flock = visitors[scene.life]?.sky ? 1 - (scene.lifeAlpha ?? 1) : 1
      drawFlock(ctx, scene, t, flock)
    },
    prepare(t) {
      scene.prey = null
      const { life, motion } = scene
      if (visitor !== visitors[life]) {
        visitor = visitors[life]
        state = { alarm: 10, scare: 0, approach: 0, dt: 0, home: motion.tipX == null }
        lastTime = t
      }
      if (!visitor) return prepareStormDucks(scene, t)
      state.dt = Math.max(0, t - lastTime)
      // 每次惊动只触发一次。换季轮到同一来客时，从它自己的登场动作开始。
      state.alarm = motion.scare > state.scare ? (1 - motion.scare) * 1.6 : state.alarm + state.dt
      state.scare = motion.scare
      lastTime = t
      if (visitor.crossing && scene.lifeAlpha !== 0) return visitor.crossing(scene, scene.lifeAge ?? t, state)
      return prepareStormDucks(scene, t)
    },
    water(ctx, t) {
      // 额外来访只借用浅滩。小龟仍按自己的时钟晒背，天上的雁继续飞。
      const p = scene.shallowEgret
      if (scene.titleScreen && p != null && scene.baskingSite?.drop > .55 &&
          !scene.boat && !scene.shelter && scene.life !== 'egret') {
        draw(egret, ctx, t, undefined, {
          ...scene, life: 'egret', lifeProgress: p, lifeAlpha: ease(Math.min(p, 1 - p) / .12),
        })
      }
      if (!visitor) return
      // 首页按出场时段计时，对局沿用场景时间。全屏或旋转重绘时不从头起步。
      const age = scene.lifeAge ?? t
      visitor.prepare?.(scene, age, state)
      draw(visitor.water, ctx, age)
    },
    near(ctx, t, wind) {
      if (visitor) draw(visitor.near, ctx, scene.lifeAge ?? t, wind)
    },
  }
}
