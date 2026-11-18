import test from 'node:test'
import assert from 'node:assert/strict'
import { dockCats } from '../src/game/environment/cats.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { seasonAt } from '../src/game/environment/seasons.js'

function scene(before) {
  return { ...homeEnvironment(5490.625 + before, 4), titleScreen: true,
    stormStory: { before, seconds: before - 6.52 } }
}

test('the grey cat lifts the kitten born that summer without changing its size', () => {
  const s = scene(-3.35)
  const [silver, ginger, kitten] = dockCats(s)
  const normal = dockCats({ ...s, stormStory: null })
  assert.equal(silver.carry.kitten, kitten)
  assert.equal(silver.carry.lift, 1)
  assert.ok(kitten.age < .1)
  assert.equal(kitten.size, normal[2].size)
  assert.equal(kitten.born, normal[2].born)
  assert.ok(silver.departure > 0 && !ginger.departure)
  const [safe, last] = dockCats(scene(-1))
  assert.equal(safe.departure, 1)
  assert.ok(last.departure > 0 && last.departure < 1)
  assert.deepEqual(dockCats(scene(4)), [])
})

test('daily retreat finishes before the storm and older offspring walk independently', () => {
  const s = { ...scene(-2.5), ...seasonAt(194, 12), dayIndex: 6763, dayOfYear: 194, worldDay: 6763.5 }
  assert.equal(dockCats(s)[0].carry.lift, 1)
  const next = { ...s, worldDay: s.worldDay + 365, yearIndex: s.yearIndex + 1 }
  const [silver, ginger, blaze] = dockCats(next)
  assert.ok(!silver.carry && blaze.departure > 0 && !ginger.departure)
  const left = dockCats({ ...s, stormStory: { before: -.9, seconds: -2.5 } })
  assert.equal(left[1].departure, 1)
  const sunny = { ...s, stormStory: { before: 24, seconds: 22, after: 0 } }
  assert.deepEqual(dockCats(sunny), dockCats({ ...s, stormStory: null }))
})
