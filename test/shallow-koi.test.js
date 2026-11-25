import test from 'node:test'
import assert from 'node:assert/strict'
import { createYear } from '../src/game/environment/year.js'
import { dockLayout } from '../src/game/draw/dock.js'
import { baskingSite } from '../src/game/draw/stormPond.js'
import { koi } from '../src/game/draw/wildlife/water.js'

test('逐日退水，锦鲤游线给摆尾留空，猫看见的水花仍在落点', () => {
  const day = createYear(0, 4)(3100)
  const ctx = new Proxy({ globalAlpha: 1 }, { get: (c, key) => c[key] ?? (() => {}) })
  assert.equal(day.life, 'koi')
  for (const [w, h] of [[1000, 1000], [850, 1840], [1778, 1000]]) {
    for (const quiet of [true, false]) {
      const shore = Math.round(h * (quiet ? (h > w ? .809 : .761) : (h > w ? .821 : .766)))
      const scene = { ...day, titleScreen: true, quiet, w, h, shore, dock: dockLayout(w, h, shore) }
      const site = baskingSite(scene)
      assert.equal(site.drop, 1)
      const at = (t, stone = site) => {
        scene.baskingSite = stone
        koi(ctx, scene, t, { alarm: 10 })
        return scene.prey
      }
      const flat = at(day.lifeAge, { ...site, drop: 0 })
      assert.deepEqual(flat, at(day.lifeAge, null))
      const { splash } = at(day.lifeAge)
      assert.equal(splash.hit, flat.splash.hit)
      const hit = at(day.lifeAge - splash.hit)
      assert.ok(Math.hypot(hit.x - splash.x, hit.y - splash.y) < 1e-6)
      for (let t = 0; t < day.lifeDuration; t += 1 / 30) {
        const fish = at(t)
        assert.ok(fish.y < site.y - 39 * site.scale)
        assert.ok(fish.y > shore)
      }
    }
  }
})
