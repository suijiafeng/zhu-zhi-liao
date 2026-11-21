import test from 'node:test'
import assert from 'node:assert/strict'
import { homeEnvironment } from '../src/game/environment/home.js'
import { createYear } from '../src/game/environment/year.js'
import { pondWater } from '../src/game/environment/pond.js'
import { dockLayout } from '../src/game/draw/dock.js'
import { baskingSite } from '../src/game/draw/stormPond.js'

const preview = t => ({ ...homeEnvironment(t, 1), titleScreen: true })

test('石面最高只到水线，涨退水和来客更替不移动石头，木桩与浅滩的水线同步', () => {
  for (const [w, h] of [[1600, 1000], [850, 1840], [1000, 1000]]) {
    const shore = Math.round(.8 * h)
    const dock = dockLayout(w, h, shore)
    const at = t => baskingSite({ ...preview(t), w, h, shore, dock, quiet: true })
    const { x, y, scale, waterline } = at(76)
    assert.ok(waterline < 0)
    assert.equal(at(95).waterline, 0)
    for (let t = 76; t < 118; t += .25) {
      const site = at(t)
      assert.deepEqual([site.x, site.y, site.scale], [x, y, scale])
      assert.ok(site.waterline <= 0)
      assert.ok(Math.abs((site.waterline - waterline) * scale - site.waterShift) < 1e-8)
    }
  }
})

test('快览晴夏先退水后见龟，龟走后再涨水，来客本身不改变水位', () => {
  const water = t => pondWater(preview(t)).drop
  assert.equal(water(76), 0)
  assert.ok(water(78) > 0 && water(78) < water(79))
  assert.equal(preview(80.2).life, 'ducks')
  assert.equal(water(80.2), 1)
  for (let t = 81; t <= 110; t++) {
    const scene = preview(t)
    assert.equal(scene.life, 'turtle')
    assert.equal(pondWater({ ...scene, life: null, lifeAlpha: 0 }).drop, 1)
    assert.equal(water(t), 1)
  }
  assert.equal(water(111), 1)
  assert.equal(preview(114).life, 'bat')
  assert.ok(water(114) < 1 && water(114) > 0)
  assert.equal(water(118), 0)
})

test('逐日同样有龟的夏天，平水和低水都能来访', () => {
  for (const [seed, t, drop] of [[8, 2360, 0], [22, 2312, 1]]) {
    const year = createYear(0, seed)
    const scene = year(t)
    assert.equal(scene.life, 'turtle')
    assert.equal(scene.season, 'summer')
    assert.equal(pondWater({ ...scene, titleScreen: true }).drop, drop)
  }
})

test('涨水盖过浅滩，不能由暴雨前的晴天或旧泥痕露石', () => {
  const scene = preview(95)
  const stormStory = { day: 193.5, days: .1, seconds: 3, after: -20 }
  assert.ok(pondWater({ ...scene, stormStory }).drop < 0)
  const old = { ...stormStory, days: 71, seconds: 64, after: 38 }
  const { drop, mud } = pondWater({ ...scene, dryDay: false, season: 'autumn', stormStory: old })
  assert.equal(drop, 0)
  assert.ok(mud > 0)
  const game = { hour: 12, temperature: 25, weather: 'clear', titleScreen: false }
  assert.equal(pondWater(game).drop, 1)
  assert.equal(pondWater({ ...game, afterRain: true }).drop, 0)
})
