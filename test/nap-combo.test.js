import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState } from '../src/game/state.js'
import { createEventHelpers, updateEvent } from '../src/game/events.js'
import { stepScoring } from '../src/game/scoring.js'
import { setMuted } from '../src/audio/context.js'

setMuted(true)

function round(combo = 12, grace = 65) {
  const S = createGameState('classic')
  Object.assign(S, {
    mod: { driftFrames: 10000 }, zone: { lo: .14, hi: .3 },
    combo, maxCombo: combo, comboT: grace,
    event: { type: 'nap', t: 240, warn: 60 },
  })
  const helpers = createEventHelpers(S)
  const frames = n => {
    for (let i = 0; i < n; i++) {
      S.tick++
      stepScoring(S, helpers)
      updateEvent(S, helpers)
    }
  }
  return { S, frames }
}

for (const pinched of [true, false]) {
  test('a quiet nap preserves the earned streak without scoring new beats: ' + (pinched ? 'pinch' : 'slow spin'), () => {
    const { S, frames } = round()
    S.pinched = pinched
    S.speed = pinched ? .24 : .1
    S.crowd = 20
    S.rosinBoost = 180 // widened green zone includes the natural-quiet boundary at .1
    S.inZoneFrames = 29
    frames(239)
    assert.equal(S.crowd, 20)
    assert.deepEqual([S.combo, S.comboT, S.inZoneFrames, S.score], [12, 65, 0, 0])
    frames(1)
    assert.equal(S.crowd, 35)
    assert.equal(S.event, null)
    assert.deepEqual([S.combo, S.comboT, S.stats.naps, S.score], [12, 65, 1, 150])
    S.pinched = false
    S.speed = .2
    frames(30)
    assert.deepEqual([S.combo, S.comboT, S.score], [13, 90, 215])
  })
}

test('the ordinary timeout resumes with only the remaining grace, not a fresh allowance', () => {
  const { S, frames } = round(9, 3)
  S.pinched = true
  frames(240)
  assert.equal(S.event, null)
  frames(3)
  assert.deepEqual([S.combo, S.comboT], [9, 0])
  frames(1)
  assert.equal(S.combo, 0)
})

test('a nap does not restore a streak that ended before it started', () => {
  const { S, frames } = round(0, 0)
  S.speed = .05
  frames(240)
  assert.equal(S.combo, 0)
  S.speed = .21
  frames(30)
  assert.deepEqual([S.combo, S.score], [1, 155])
})

test('noise above the quiet threshold counts down grace and waking the sleeper still breaks the streak', () => {
  const { S, frames } = round(12, 90)
  S.speed = .10001
  frames(60)
  assert.deepEqual([S.combo, S.comboT], [12, 30])
  frames(1)
  assert.deepEqual([S.event, S.combo, S.stats.naps, S.score], [null, 0, 0, 0])
})

test('pinching or resting outside a nap never protects a streak', () => {
  for (const pinched of [true, false]) {
    const { S, frames } = round(12, 3)
    S.event = null
    S.eventCooldown = 420
    S.pinched = pinched
    S.speed = pinched ? .2 : 0
    frames(4)
    assert.deepEqual([S.combo, S.comboT, S.inZoneFrames], [0, 0, 0])
  }
})
