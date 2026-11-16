import assert from 'node:assert/strict'
import test from 'node:test'
import { bankYear, bridgeHistory, peachHistory } from '../src/game/environment/bankHistory.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { createYear } from '../src/game/environment/year.js'
import { villageLayers } from '../src/game/draw/villageLayer.js'

test('春初之前渐入的岸景和换年后是同一座桥，元旦不换年', () => {
  const year = createYear(287.5)
  for (const at of [homeEnvironment, year]) {
    const frames = t => villageLayers({ ...at(t), titleScreen: true })
    const winter = frames(287)
    const spring = frames(287.5)
    assert.ok(winter.some(f => f.season === 'winter' && f.yearIndex === 0))
    assert.ok(winter.some(f => f.season === 'spring' && f.yearIndex === 1))
    assert.ok(Math.abs(winter.reduce((n, f) => n + f.alpha, 0) - 1) < 1e-8)
    assert.ok(spring.every(f => f.season === 'spring' && f.yearIndex === 1))
  }
  assert.equal(year(287.5 - 59 * 24).yearIndex, 0)
  assert.equal(bankYear({ ...homeEnvironment(0), titleScreen: false }, 'spring'), undefined)
})

test('修桥只换一处石料，旧缝保留，跨年直接查到补石和青苔', () => {
  for (const seed of [0, 8173, 4294967295]) {
    const repaired = new Set()
    for (let year = 1; year < 60; year++) {
      const before = bridgeHistory(seed, year - 1)
      const now = bridgeHistory(seed, year)
      assert.ok(now.filter(stone => stone.fresh === 1).length <= 1)
      for (const [index, stone] of now.entries()) {
        assert.equal(stone.pattern, before[index].pattern)
        if (stone.fresh === 1) {
          repaired.add(index)
          assert.equal(stone.moss, 0)
        } else {
          assert.ok(stone.fresh <= before[index].fresh)
          assert.ok(stone.moss >= before[index].moss)
        }
      }
    }
    assert.equal(repaired.size, 4)
    const time = 300 * 100000 + 20
    const quick = homeEnvironment(time, seed)
    const slow = createYear(time, seed)(time)
    assert.deepEqual(bridgeHistory(seed, quick.yearIndex), bridgeHistory(seed, slow.yearIndex))
  }
})

test('桃树旧枝折后留疤再发芽，主干不会在新春或换代时缩回去', () => {
  for (const seed of [0, 27, 719]) {
    const at = year => peachHistory(seed, year)
    const broken = Array.from({ length: 24 }, (_, year) => year).find(year => at(year).scar === 1)
    assert.ok(at(broken - 1).shoot === 1 && at(broken).shoot === 0)
    assert.ok(at(broken + 3).shoot > 0 && at(broken + 3).shoot < 1)
    assert.ok(at(broken + 9).shoot === 1 && at(broken + 9).scar > 0)
    assert.ok(at(60).trunk > at(broken).trunk && at(broken).trunk > at(0).trunk)
    assert.ok(at(100000).trunk <= 39)
  }
})
