import test from 'node:test'
import assert from 'node:assert/strict'
import { keepsakeAt } from '../src/game/environment/keepsake.js'

test('bamboo and paper keep their scars across changes of hands', () => {
  const fresh = keepsakeAt(0), first = keepsakeAt(5), old = keepsakeAt(60)
  assert.equal(fresh.scratch, 0)
  assert.equal(first.scratch, 1)
  assert.equal(first.upperPatch, 0)
  assert.equal(keepsakeAt(20).upperPatch, 1)
  assert.equal(keepsakeAt(30).notch, 1)
  assert.equal(old.lowerPatch, 0)
  assert.equal(keepsakeAt(75).lowerPatch, 1)
  for (const year of [60, 120, 600]) {
    const toy = keepsakeAt(year)
    assert.ok(toy.patina >= keepsakeAt(year - .01).patina)
    assert.equal(toy.scratch, 1)
    assert.equal(toy.notch, 1)
    assert.equal(toy.upperPatch, 1)
  }
})

test('the cord fades, the first repair leaves a knot and later renewals keep it', () => {
  assert.equal(keepsakeAt(3.5).knot, 0)
  for (const renewal of [4, 29, 54, 79, 104]) {
    assert.ok(keepsakeAt(renewal - .5).faded > .95)
    assert.ok(keepsakeAt(renewal + .5).faded < .06)
    assert.equal(keepsakeAt(renewal + .5).knot, 1)
  }
  assert.equal(keepsakeAt(60).knot, 1)
})
