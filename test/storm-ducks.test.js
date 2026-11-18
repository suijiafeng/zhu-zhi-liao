import test from 'node:test'
import assert from 'node:assert/strict'
import { dockLayout } from '../src/game/draw/dock.js'
import { stormDucks } from '../src/game/draw/wildlife/stormDucks.js'
import { daysPerYear, seasonAt } from '../src/game/environment/seasons.js'

function summer(year = 0, w = 1600, h = 1000) {
  const shore = Math.round(h * (w > h ? .766 : .821))
  return {
    titleScreen: true, worldDay: year * daysPerYear + 193.5, worldSeed: 3, ...seasonAt(194, 12),
    w, h, shore, dock: dockLayout(w, h, shore), eaves: [{ x: w * .31, y: shore - 90, size: 1 }],
    nest: { single: false }, stormStory: { before: -4.8, after: -30, duration: 10.6 },
  }
}

const returning = (s, p) => stormDucks({ ...s, stormStory: { before: 20, after: p * 10.6, duration: 10.6 } })

test('the same family waits beside the reeds, then swims back in the opposite direction', () => {
  for (const [year, keys] of [
    [0, ['white-0', 'yellow-0', 'chestnut-0']],
    [2, ['yellow-0', 'white-1', 'down-0']],
    [4, ['chestnut-0', 'yellow-0', 'white-0']],
  ]) {
    const s = summer(year)
    const before = stormDucks(s).group
    const back = returning(s, .3).group
    for (const family of [before, back]) {
      assert.deepEqual(family.map(duck => duck.member.key), keys)
      assert.ok(family.every(duck => duck.alpha > .99 && duck.y > s.shore && duck.y < s.h))
    }
    assert.ok(before[0].x > before[2].x && before[0].look === 1)
    assert.ok(back[0].x < back[2].x && back[0].look === 0)
    const sheltered = stormDucks({ ...s, stormStory: { before: -.05 } }).group
    assert.ok(sheltered.every(duck => duck.x > s.w * .95 && duck.alpha < .05))
  }
})

test('a normal visit and severe weather leave no second family on the water', () => {
  const s = summer()
  for (const override of [
    { titleScreen: false }, { stormStory: null }, { stormStory: { before: 0, after: -1, duration: 10 } },
    { weather: 'storm' }, { weather: 'hail' }, { life: 'ducks', lifeAlpha: .1 },
  ]) assert.equal(stormDucks({ ...s, ...override }), undefined)
  assert.ok(stormDucks({ ...s, life: 'ducks', lifeAlpha: 0 }))
  assert.equal(returning({ ...s, weather: 'thunderstorm' }, .3), undefined)
  assert.equal(returning(s, 1), undefined)
})

test('the last duck drops a feather that reaches the swallow on both screen shapes', () => {
  for (const s of [summer(), summer(4, 850, 1820)]) {
    assert.equal(returning(s, .4).feather, undefined)
    const { group, feather } = returning(s, .42)
    assert.ok(feather.x > group[2].x && feather.x - group[2].x < 30)
    assert.equal(feather.y, group[2].y)
    const pickup = 6.5 / 10.6
    const last = returning(s, pickup - .0001).feather
    assert.ok(Math.abs(last.x - .385 * s.w) < .01)
    assert.ok(Math.abs(last.y - s.shore - .028 * s.dock.water) < .01)
    assert.equal(returning(s, pickup)?.feather, undefined)
    const alone = returning({ ...s, nest: { single: true } }, .85)
    assert.ok(!alone.group.length && alone.feather.x < last.x)
  }
})
