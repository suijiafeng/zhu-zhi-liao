import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState, tryFly } from '../src/game/state.js'
import { createEventHelpers, updateEvent } from '../src/game/events.js'
import { stepPhysics } from '../src/game/physics.js'
import { stepScoring } from '../src/game/scoring.js'
import { setMuted } from '../src/audio/context.js'

setMuted(true)
function round() {
  const S = createGameState('classic')
  Object.assign(S, { mod: { driftFrames: 100000, feverThreshold: 101 }, zone: { lo: .18, hi: .28 }, eventCooldown: 100000 })
  const helpers = createEventHelpers(S)
  const frames = (n, speed = .22) => {
    for (let i = 0; i < n; i++) {
      S.speed = speed
      S.tick++
      stepScoring(S, helpers)
    }
  }
  return { S, helpers, frames }
}

test('only thirty actual green ticks, across several short rests, form the first beat', () => {
  const { S, frames } = round()
  frames(10); frames(20, .10); frames(12); frames(30, .1)
  assert.deepEqual([S.score, S.combo, S.comboT, S.inZoneFrames], [0, 0, 40, 22])
  frames(7)
  assert.equal(S.score, 0)
  frames(1)
  assert.deepEqual([S.score, S.combo, S.comboT, S.inZoneFrames], [5, 1, 90, 0])
})

test('steady green scoring and established grace are unchanged', () => {
  const { S, frames } = round()
  frames(30 * 20)
  assert.equal(S.score, 5 * (15 * 16 / 2 + 15 * 5))
  assert.equal(S.combo, 20)
  assert.equal(S.comboT, 90)
  // Partial green time cannot renew the previous beat's grace.
  frames(45, 0); frames(1); frames(45, 0); frames(1)
  assert.deepEqual([S.combo, S.comboT, S.inZoneFrames], [20, 0, 2])
  frames(1, 0)
  assert.deepEqual([S.combo, S.comboT, S.inZoneFrames], [0, 0, 0])
})

test('a shield is earned on the eighth beat and only replenished by a new qualifying beat', () => {
  for (const streak of [8, 16, 21]) {
    const { S, helpers, frames } = round()
    frames(8 * 30 - 1)
    assert.equal(S.shield, false)
    frames(1)
    assert.equal(S.shield, true)
    frames((streak - 8) * 30)
    const score = S.score
    S.speed = .48
    S.tension = .999
    stepPhysics(S, helpers)
    const remaining = Math.floor(streak / 2)
    assert.deepEqual([S.shield, S.combo, S.stats.shields, S.brokenN], [false, remaining, 1, 0])

    S.speed = 0
    stepPhysics(S, helpers)
    assert.equal(S.shield, false)
    assert.equal(S.score, score)
    const needed = Math.max(1, 8 - remaining)
    frames(needed * 30 - 1)
    assert.equal(S.shield, false)
    frames(1)
    assert.deepEqual([S.shield, S.combo], [true, remaining + needed])
  }
})

test('cheers, score notes, confetti and scenery timers leave gameplay randomness untouched', () => {
  const { S, helpers, frames } = round()
  S.crowd = 70
  S.mod.thunder = S.mod.lightning = true
  const original = Math.random
  try {
    Math.random = () => assert.fail('visual feedback used gameplay randomness')
    frames(30)
    helpers.burstConfetti(4)
  } finally {
    Math.random = original
  }
  assert.ok(S.crowdFaces.some(f => f.wa > 0))
  assert.equal(S.notes.length, 1)
  assert.equal(S.confetti.length, 4)
})

test('tiny, sparse green touches cannot keep rearming first-grace or farm points', () => {
  const { S, frames } = round()
  for (let i = 0; i < 30; i++) { frames(1); frames(90, .15) }
  assert.equal(S.score, 0)
  frames(1, 0)
  assert.equal(S.inZoneFrames, 0)
  frames(30)
  assert.equal(S.score, 5)
})

test('long gaps, pinching, and dangerous red speed discard pending beats', () => {
  for (const kind of ['long', 'pinched', 'red']) {
    const { S, frames } = round()
    frames(29)
    if (kind === 'long') frames(91, 0)
    if (kind === 'pinched') { S.pinched = true; frames(1); S.pinched = false }
    if (kind === 'red') { S.zone.hi = .45; frames(1, .43) }
    assert.equal(S.inZoneFrames, 0, kind)
    frames(1)
    assert.equal(S.score, 0, kind)
  }
})

test('shield absorption, a broken line and release discard pending beats without awarding new points', () => {
  for (const kind of ['shield','break','fly']) {
    const { S, frames, helpers } = round()
    frames(29)
    if (kind === 'fly') {
      S.flyCharge = 100
      assert.equal(tryFly(S, helpers), true)
      assert.equal(S.score, 500)
    } else {
      S.speed = .48; S.tension = .999; S.shield = kind === 'shield'
      stepPhysics(S, helpers)
      assert.equal(S.score, 0)
    }
    assert.equal(S.inZoneFrames, 0, kind)
  }
})

test('quiet nap still keeps an earned streak, not incomplete beats, and waking the sleeper cannot bank a fragment', () => {
  for (const quiet of [true, false]) {
    const { S, frames, helpers } = round()
    frames(30 * 12 + 29)
    S.event = { type: 'nap', t: 1, warn: 0 }
    let score = S.score
    S.pinched = quiet; frames(1, quiet ? .22 : .15)
    // Wake with a noisy speed above .1 and outside green.
    updateEvent(S, helpers)
    assert.equal(S.inZoneFrames, 0)
    assert.equal(S.combo, quiet ? 12 : 0)
    S.pinched = false
    frames(1)
    assert.equal(S.score, score + (quiet ? 150 : 0))
  }
})
