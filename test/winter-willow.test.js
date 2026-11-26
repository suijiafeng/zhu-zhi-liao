import assert from 'node:assert/strict'
import test from 'node:test'
import { drawWillows } from '../src/game/draw/willow.js'
import { homeEnvironment } from '../src/game/environment/home.js'

// 略去摇椅，冬柳没有叶片，画出的椭圆都是离枝的雪。
function flakes(time, view = {}, elapsed = time) {
  const scene = {
    ...homeEnvironment(time, 0), worldDay: null, w: 1778, h: 1000, shore: 761,
    titleScreen: true, quiet: true, ...view,
  }
  const snow = []
  const ctx = new Proxy({
    globalAlpha: 1,
    ellipse(x, y, rx, ry) { snow.push({ x, y, rx, ry }) },
  }, { get: (target, key) => target[key] ?? (() => {}) })
  drawWillows(ctx, scene, elapsed, () => scene.windStrength)
  return snow
}

test('首页冬柳晴天抖落细雪，风雪天落下雪团，重绘接续同一次落雪', () => {
  const sun = flakes(222.15)
  const storm = flakes(243.65)
  assert.ok(sun.length && storm.length)
  assert.ok(Math.max(...sun.map(f => f.ry)) < Math.max(...storm.map(f => f.ry)))
  for (const t of [222.15, 243.65]) {
    const snow = flakes(t)
    assert.ok(flakes(t + .15)[0].y > snow[0].y)
    assert.deepEqual(flakes(t, {}, 0), snow)
  }
})

test('没有积雪、片段淡出、逐日和对局时不额外落雪', () => {
  for (const view of [{ snowCover: 0 }, { detailAlpha: 0 }, { quiet: false }, { titleScreen: false }]) {
    for (const t of [222.15, 243.65]) assert.deepEqual(flakes(t, view), [])
  }
})
