import test from 'node:test'
import assert from 'node:assert/strict'
import { dockCats } from '../src/game/environment/cats.js'
import { duckFamily } from '../src/game/environment/ducks.js'
import { daysPerYear, seasonAt, seasons } from '../src/game/environment/seasons.js'

function scene(yearIndex, days, worldSeed = 0) {
  const worldDay = seasons.spring.start - 1 + yearIndex * daysPerYear + days
  const day = Math.floor(worldDay) % daysPerYear + 1
  return { ...seasonAt(day, worldDay % 1 * 24), worldDay, worldSeed, yearIndex, titleScreen: true }
}

const cats = (year, days) => dockCats(scene(year, days))
const ducks = (year, days, lifeProgress = .5) => duckFamily({ ...scene(year, days), lifeProgress }).members

test('the first kitten grows through winter, returns after outings and inherits the dock', () => {
  const [orange] = cats(0, 20)
  const [silver, ginger, kitten] = cats(0, 120)
  assert.equal(orange.key, ginger.key)
  assert.deepEqual(kitten.parents, [ginger.key, silver.key])
  const child = (year, days) => cats(year, days).find(cat => cat.key === kitten.key)
  for (const [year, days] of [[0, 305], [0, 306], [1, 1], [3, 190], [7, 240]]) {
    const cat = child(year, days)
    assert.equal(cat.born, kitten.born)
    assert.ok(cat.size > kitten.size && cat.age > kitten.age)
  }
  assert.ok(Array.from({ length: 365 }, (_, day) => child(6, day)).some(cat => !cat))
  assert.ok(cats(12, 1).find(cat => cat.id === 'ginger').old > .9)
  const last = cats(14, 32)
  assert.equal(last.length, 1)
  assert.equal(last[0].key, kitten.key)
  assert.equal(last[0].round, 1)
  assert.deepEqual(cats(15, 150), [])
  assert.notEqual(cats(16, 50)[0].key, orange.key)
  assert.equal(cats(17, 160).length, 2)
  assert.equal(cats(18, 160).length, 3)
})

test('the duck at the back takes the lead and later waits for its mother', () => {
  const [mother, yellow, chestnut] = ducks(0, 42)
  assert.ok(mother.look && chestnut.marked && chestnut.offset < yellow.offset)
  assert.ok(ducks(0, 42, .8)[2].offset > chestnut.offset)
  assert.ok(ducks(0, 118)[2].growth > chestnut.growth)
  const leader = ducks(0, 205)[2]
  assert.ok(leader.offset > 0 && leader.key === chestnut.key)
  assert.ok(ducks(1, 42).every(duck => duck.growth === 1))
  const [slow, middle, front] = ducks(4, 42)
  assert.equal(slow.key, mother.key)
  assert.equal(front.key, chestnut.key)
  assert.ok(front.look && front.marked && front.offset > middle.offset && middle.offset > slow.offset)
  assert.ok(!ducks(4, 42, .8)[2].look)
  const [parent, daughter] = ducks(2, 108)
  assert.equal(parent.key, yellow.key)
  assert.equal(daughter.mother, parent.key)
  const [next] = ducks(6, 42)
  assert.equal(next.key, daughter.key)
  assert.equal(next.born, daughter.born)
  assert.ok(next.age > daughter.age && next.growth > daughter.growth)
})

test('visits depend on world dates, without replaying years or ageing the game animals', () => {
  const far = scene(100002, 160, 175)
  const expected = [dockCats(far), duckFamily(far)]
  assert.notEqual(dockCats(scene(0, 120, 175))[0].born, cats(0, 120)[0].born)
  const daily = { ...far, dayOfYear: 220, plantSeed: 119 }
  assert.deepEqual([dockCats(daily), duckFamily(daily)], expected)
  assert.deepEqual(dockCats({ ...far, shelter: 1 }), [])
  const game = { ...far, titleScreen: false }
  assert.deepEqual(dockCats(game), [{ id: 'ginger', size: 1 }])
  assert.deepEqual(duckFamily(game), { growth: 0, gap: -118, passing: 0 })
})
