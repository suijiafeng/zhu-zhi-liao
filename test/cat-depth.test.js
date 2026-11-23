import test from 'node:test'
import assert from 'node:assert/strict'
import { dockLayout } from '../src/game/draw/dock.js'
import { dockCatPlaces } from '../src/game/draw/tabby.js'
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
