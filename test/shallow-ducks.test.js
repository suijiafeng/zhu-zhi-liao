import test from 'node:test'
import assert from 'node:assert/strict'
import { dockLayout } from '../src/game/draw/dock.js'
import { waterDepth } from '../src/game/draw/perspective.js'
import { baskingSite } from '../src/game/draw/stormPond.js'
import { ducks } from '../src/game/draw/wildlife/ducks.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { createYear } from '../src/game/environment/year.js'

const views = [[1778, 1000], [850, 1840], [1000, 1000]]

function frame(environment, w, h, quiet) {
  const tall = Math.min(1, Math.max(0, h / w - 1))
  const shore = Math.round(h * (quiet ? .761 + .048 * tall : .766 + .055 * tall))
  const scene = { ...environment, titleScreen: true, quiet, w, h, shore, dock: dockLayout(w, h, shore) }
  return { ...scene, baskingSite: baskingSite(scene) }
}

const flock = scene => ducks(scene, scene.lifeAge, { alarm: 10 })
const atLevel = (scene, drop) => flock({ ...scene, baskingSite: { ...scene.baskingSite, drop } })

test('逐日低水时栗顶沿浅滩外缘游过，远水的两只仍走原路', () => {
  const year = createYear(0, 1)
  for (const [w, h] of views) {
    const scene = frame(year(3245.5), w, h, false)
    assert.equal(scene.life, 'ducks')
    assert.equal(scene.baskingSite.drop, 1)
    const low = flock(scene)
    const flat = atLevel(scene, 0)
    assert.deepEqual(flat, flock({ ...scene, baskingSite: null }))
    assert.deepEqual(low.slice(0, 2), flat.slice(0, 2))
    const middle = atLevel(scene, .7)[2]
    assert.ok(low[2].y < middle.y && middle.y < flat[2].y)
    assert.ok(low[2].y > low[1].y)
    assert.equal(low[2].depth, waterDepth(scene, low[2].y))
    const upstream = frame(year(3243.5), w, h, false)
    assert.deepEqual(flock(upstream), atLevel(upstream, 0))
  }
})

test('快览秋日绕石仍从近侧超越，游向桥洞时回到原水道', () => {
  for (const [w, h] of views) {
    for (const [t, ahead] of [[148.5, false], [149, true]]) {
      const scene = frame(homeEnvironment(t, 5), w, h, true)
      const low = atLevel(scene, 1)
      const flat = atLevel(scene, 0)
      assert.ok(low.every((bird, i) => bird.x === flat[i].x && bird.y < flat[i].y))
      assert.equal(low[2].x > low[0].x, ahead)
      assert.ok(low[2].y > low[0].y && low[2].y < scene.baskingSite.y)
    }
    const bridge = frame(homeEnvironment(159, 5), w, h, true)
    assert.deepEqual(atLevel(bridge, 1), atLevel(bridge, 0))
  }
})
