import test from 'node:test'
import assert from 'node:assert/strict'
import { dockLayout } from '../src/game/draw/dock.js'
import { depthScale } from '../src/game/draw/perspective.js'
import { dockCatPlaces } from '../src/game/draw/tabby.js'
import { traceInsect } from '../src/game/draw/wildlife/insects.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { koiVisit } from '../src/game/environment/koiVisit.js'
import { prepareStormStory } from '../src/game/environment/stormStory.js'

const views = [[1600, 1000, 761], [850, 1840, 1489], [1000, 1000, 761]]

function at([w, h, shore], time, seed) {
  const scene = { ...homeEnvironment(time, seed), titleScreen: true, w, h, shore, dock: dockLayout(w, h, shore) }
  prepareStormStory(scene)
  return scene
}

test('猫一家按落脚点由远到近，体型仍随年龄变化，独处时沿用追蝶位置', () => {
  for (const view of views) {
    const s = at(view, 85, 0)
    const places = dockCatPlaces(s)
    assert.deepEqual(places.map(p => p.cat.id), ['silver', 'ginger', 'blaze'])
    const [far, mid, near] = places
    assert.ok(far.y < mid.y && mid.y < near.y)
    assert.ok(far.size / far.cat.size < mid.size / mid.cat.size)
    assert.ok(mid.size / mid.cat.size < near.size / near.cat.size)
    assert.ok(near.size < far.size)
    const [solo] = dockCatPlaces({ ...s, titleScreen: false })
    assert.deepEqual({ x: solo.x, y: solo.y, size: solo.size }, s.dock.cat)
  }
})

test('白额避开水花时退到橘猫身后，灰猫叼起它后则一起从橘猫面前经过', () => {
  for (const view of views) {
    const s = at(view, 85, 4)
    s.prey = { splash: koiVisit(s, s.lifeAge) }
    const [hidden, , ginger] = dockCatPlaces(s)
    assert.equal(hidden.cat.id, 'blaze')
    assert.equal(ginger.cat.id, 'ginger')
    assert.ok(hidden.y < ginger.y && hidden.x < ginger.x)

    const [waiting] = dockCatPlaces(at(view, 5484, 4))
    assert.equal(waiting.cat.id, 'silver')
    const crossing = dockCatPlaces(at(view, 5487.5, 4))
    assert.deepEqual(crossing.map(p => p.cat.id), ['ginger', 'silver', 'blaze'])
    const [last, carrier, held] = crossing
    assert.ok(carrier.x < last.x && carrier.y > last.y && carrier.size > waiting.size)
    assert.equal(held.lift, 1)
    assert.equal(held.y, carrier.y)
    assert.ok(Math.abs(held.size / held.cat.size - carrier.size / carrier.cat.size) < 1e-10)
  }
})

test('灰猫坐稳、转身和叼幼猫时，尾巴与外桩留有空隙，河里的近景尺度不变', () => {
  for (const view of [...views, [1778, 1000, 761], [1250, 1000, 761]]) {
    for (const t of [41, 230, 313, 5485.55, 5486.66, 5487.35]) {
      const scene = at(view, t, 4)
      const { width, water } = scene.dock
      const silver = dockCatPlaces(scene).find(({ cat }) => cat.id === 'silver')
      assert.ok(silver)
      const reach = silver.travel ? 92 : 74
      assert.ok(silver.x + reach * silver.size < width * (462 - 21) / 500)
      assert.equal(depthScale(scene, 1), Math.min(1.35, width / 343, water / 215))
    }
  }
})

test('蝴蝶飞到爪边时灰猫后退收尾，白额伸爪不再挡住灰猫的脸', () => {
  for (const view of [...views, [1778, 1000, 761]]) {
    const scene = at(view, 626.9, 1)
    scene.motion = { tipX: null }
    const [rest] = dockCatPlaces(scene)
    traceInsect(scene, 626.9, { alarm: 10, approach: 0, dt: 0 })
    const [silver, , blaze] = dockCatPlaces(scene)
    assert.equal(silver.cat.id, 'silver')
    assert.equal(blaze.cat.id, 'blaze')
    assert.ok(silver.x > rest.x)
    // 前爪伸直时最远到 75，灰猫低头时鼻尖距中心约 30。
    assert.ok(blaze.x + 75 * blaze.size < silver.x - 30 * silver.size)
    assert.ok(silver.x + 35 * silver.size < scene.dock.width * (462 - 21) / 500)
  }
})
