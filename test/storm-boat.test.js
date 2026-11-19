import assert from 'node:assert/strict'
import test from 'node:test'
import { ferryAt } from '../src/game/environment/boatPass.js'

const ferry = (story, scene) => ferryAt({
  titleScreen: true, yearIndex: 18, worldSeed: 4, boat: 'sampan',
  stormStory: { seconds: 45, after: 11, duration: 10, weathered: 0, remaining: 1, ...story },
  ...scene,
})

test('只在观景里原有的船头留下擦痕，晴日停渡后换板', () => {
  assert.equal(ferry({}, { titleScreen: false }), undefined)
  assert.equal(ferry({}, { boat: null }).bow, null)
  assert.equal(ferry({}, { stormStory: null }).bow, null)
  assert.equal(ferry({ seconds: -1 }).bow, null)
  assert.equal(ferry({ seconds: .6, after: -5 }).bow.alpha, .5)
  assert.equal(ferry({ after: 9.99 }).bow.repaired, false)
  assert.deepEqual(ferry({ after: 10 }).bow, { repaired: true, weathered: 0, alpha: 1 })
})

test('旧补板逐年褪色，不重置船夫或例行修船的进度', () => {
  for (const yearIndex of [18, 19, 21, 24]) {
    const { bow, ...crew } = ferry({ weathered: 1, remaining: .5 }, { yearIndex })
    assert.deepEqual(bow, { repaired: true, weathered: 1, alpha: .5 })
    assert.deepEqual({ ...crew, bow: null }, ferry({}, { yearIndex, stormStory: null }))
  }
  assert.equal(ferry({ remaining: 0 }).bow, null)
})
