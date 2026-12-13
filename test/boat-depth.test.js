import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareFisher } from '../src/game/draw/bankAngler.js'
import { prepareBoat } from '../src/game/draw/boat.js'
import { dockLayout } from '../src/game/draw/dock.js'
import { drawCrossing } from '../src/game/draw/waterside.js'
import { createWildlife } from '../src/game/draw/wildlife.js'
import { homeEnvironment } from '../src/game/environment/home.js'

const views = [[850, 1840], [1000, 1000], [1778, 1000]]

function frame(w, h, t) {
  const shore = Math.round(h * (h > w ? .809 : .761))
  const scene = { ...homeEnvironment(t), w, h, shore, dock: dockLayout(w, h, shore),
    quiet: true, titleScreen: true, motion: { scare: 0 } }
  scene.fishing = prepareFisher(scene)
  return scene
}

// 每个角色的第一层变换是它的水线，船身摇晃和鸭子回头都在里面。
function crossing(scene, t) {
  const actors = []
  let level = 0, anchor
  const ctx = new Proxy({
    globalAlpha: 1,
    save() { if (++level === 1) anchor = null },
    restore() { level-- },
    translate(x, y) { if (level === 1) anchor ??= { x, y } },
    scale(x, y) { if (level === 1) actors.push({ ...anchor, scale: y }) },
    createLinearGradient() { return { addColorStop() {} } },
  }, { get: (target, key) => target[key] ?? (() => {}) })
  drawCrossing(ctx, scene, t, createWildlife(scene).prepare(t))
  assert.equal(level, 0)
  return actors
}

test('归桥的鸭子逐只缩小，水线越过船身后由船遮挡', () => {
  for (const [w, h] of views) {
    const near = frame(w, h, 76)
    const far = frame(w, h, 78)
    const boat = prepareBoat(far, 78)
    const actors = crossing(far, 78)
    assert.equal(actors.length, 4)
    assert.deepEqual(actors[1], { x: boat.x, y: boat.y, scale: boat.scale })
    assert.ok(actors.every((actor, i) => !i || actors[i - 1].y < actor.y))
    const mother = crossing(near, 76).find(a => a.x > w / 2)
    assert.ok(mother.scale > actors[0].scale && mother.scale < boat.scale)
  }
})

test('船夫从岸边人物的比例起算，回身招手时随船驶近', () => {
  for (const [w, h] of views) {
    const far = frame(w, h, 76)
    const approaching = prepareBoat(far, 76)
    const arrival = prepareBoat(frame(w, h, 1226), 1226)
    const turning = prepareBoat(frame(w, h, 1235.65), 1235.65)
    assert.ok(approaching.scale > far.fishing.size)
    assert.ok(turning.y > approaching.y && turning.scale > approaching.scale)
    assert.ok(turning.scale <= turning.maxScale)
    // 同一趟船从远岸转向近处，斗笠要从石阶下通过，不能盖住答礼的人。
    assert.ok(turning.scale > 1.25 * arrival.scale)
    assert.ok(turning.y - 75 * turning.scale > far.shore)
  }
})

test('夏渡过钓位时，篷顶和船夫斗笠都从岸上人脚下经过', () => {
  for (const [w, h] of [...views, [3600, 1000]]) {
    const { x, y } = frame(w, h, 84).fishing
    let roof = 0, hat = 0
    for (let i = 82 * 60; i < 88 * 60; i++) {
      const scene = frame(w, h, i / 60)
      const boat = prepareBoat(scene, i / 60)
      if (Math.abs(boat.x - x) < 54 * boat.scale) {
        assert.ok(boat.y - 60 * boat.scale > y)
        roof++
      }
      if (Math.abs(boat.x - 70 * boat.scale - x) < 20 * boat.scale) {
        assert.ok(boat.y - 76 * boat.scale > y)
        hat++
      }
    }
    assert.ok(roof && hat)
  }
})
