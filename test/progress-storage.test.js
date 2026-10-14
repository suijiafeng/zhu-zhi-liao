import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createIdStore, readBest, saveIfNewBest } from '../src/game/progressStorage.js'

test('invalid score and collection data fail safely; valid known ids are preserved', () => {
  const values = new Map()
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
  const store = createIdStore('stamps', ['first', 'fly'])
  for (const invalid of ['null', '{}', '"first"', 'broken JSON', '42']) {
    values.set('stamps', invalid)
    assert.deepEqual(store.read(), [])
  }
  values.set('stamps', '["fly","first","fly",null,42,"unknown",{}]')
  assert.deepEqual(store.read(), ['fly', 'first'])
  for (const invalid of ['NaN', 'Infinity', '-20', '{}']) {
    values.set('score', invalid)
    assert.equal(readBest('score'), 0)
  }
  values.set('score', '1270')
  assert.equal(readBest('score'), 1270)
  delete globalThis.localStorage
})

test('storage denial or quota failure preserves progress within the open game', () => {
  const values = new Map([['stamps', '["first"]']])
  globalThis.localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: () => { throw new Error('quota') },
  }
  const store = createIdStore('stamps', ['first','fly','cat'])
  store.save(['first','fly'])
  assert.deepEqual(store.read(), ['first','fly'])
  // A valid update from another tab is not lost while awaiting a successful write.
  values.set('stamps', '["first","cat"]')
  assert.deepEqual(store.read(), ['first','cat','fly'])
  delete globalThis.localStorage
  assert.deepEqual(store.read(), ['first','cat','fly'])
  assert.equal(readBest('score'), 0)
  const returned = store.read()
  returned.pop()
  assert.deepEqual(store.read(), ['first','cat','fly'])
})

test('only beating the previous best celebrates and writes a record', () => {
  const writes = []
  globalThis.localStorage = { setItem: (key, value) => writes.push([key, value]) }
  try {
    let best = 0
    const badges = [0, 5, 5, 15, 5].map(score => {
      const newBest = saveIfNewBest('endless', score, best)
      if (newBest) best = score
      return newBest
    })
    assert.deepEqual(badges, [false, true, false, true, false])
    assert.deepEqual(writes, [['endless', '5'], ['endless', '15']])
    assert.equal(saveIfNewBest('classic', 5, 0), true)
  } finally {
    delete globalThis.localStorage
  }
  // A new in-memory record still counts when storage is unavailable.
  assert.equal(saveIfNewBest('classic', 10, 5), true)
  assert.equal(saveIfNewBest('classic', 10, 10), false)
})
