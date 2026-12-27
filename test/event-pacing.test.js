import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState } from '../src/game/state.js'
import { createEventHelpers, maybeSpawnEvent, updateEvent } from '../src/game/events.js'
import { stepScoring } from '../src/game/scoring.js'
import { stepGame } from '../src/game/simulation.js'
import { setMuted } from '../src/audio/context.js'

setMuted(true)

function eventRound(event) {
  const S = createGameState('endless')
  Object.assign(S, {
    event, mod: { mult: 1 }, zone: { lo: .14, hi: .26 },
    combo: 4, maxCombo: 4, comboT: 40, crowd: 12, crowdFailArmed: true,
  })
  const helpers = createEventHelpers(S)
  const play = (ticks, speed, pinched = false) => {
    S.pinched = pinched
    for (let i = 0; i < ticks; i++) {
      S.speed = speed
      stepScoring(S, helpers)
      updateEvent(S, helpers)
    }
  }
  return { S, play }
}

test('only a controlled call protects the streak while the cat is approaching', () => {
  const { S, play } = eventRound({ type: 'cat', stage: 'stalk', t: 300, scare: 0, fromLeft: true })
  play(1, .34, true)
  assert.equal(S.comboT, 39)
  play(79, .34)
  assert.deepEqual([S.score, S.combo, S.comboT, S.crowd], [0, 4, 39, 12])
  play(1, .34)
  assert.deepEqual([S.stats.cats, S.crowd, S.score], [1, 27, 200])
  play(1, .34)
  assert.equal(S.comboT, 38)
  play(30, .2)
  assert.equal(S.combo, 5)
})

test('pinch through the gust and land a real beat before the wind dies for a bonus', () => {
  const { S, play } = eventRound({ type: 'gust', active: true, t: 150 })
  S.inZoneFrames = 29
  play(60, .18, true)
  assert.deepEqual([S.combo, S.comboT, S.inZoneFrames, S.crowd], [4, 40, 0, 12])
  play(29, .22)
  assert.equal(S.score, 0)
  play(1, .22)
  assert.deepEqual([S.event, S.stats.gusts, S.combo, S.score], [null, 1, 5, 25 + 220])
})

test('a gust pays the base reward for survival only, and cannot be won by retying a broken string', () => {
  for (const snapped of [false, true]) {
    const { S, play } = eventRound({ type: 'gust', active: true, t: 150 })
    S.broken = snapped ? 1 : 0
    play(1, 0)
    S.broken = 0
    play(149, 0)
    assert.deepEqual([S.event, S.score], [null, snapped ? 0 : 120])
  }
})

test('flight and fever slowly advance event cooldown without spawning or overlapping', () => {
  const S = createGameState('endless')
  S.eventCooldown = 1
  const helpers = createEventHelpers(S)
  S.fever = 90
  S.flight = 9
  updateEvent(S, helpers)
  assert.equal(S.eventCooldown, .75)
  for (let i = 0; i < 11; i++) updateEvent(S, helpers)
  assert.equal(S.eventCooldown, 0)
  assert.equal(S.event, null)
  assert.equal(S.fever, 90)
  assert.equal(S.flight, 9)

  S.fever = 0
  updateEvent(S, helpers)
  assert.equal(S.event, null)
  S.flight = 0
  updateEvent(S, helpers)
  assert.ok(S.event)
  const active = S.event
  maybeSpawnEvent(S, helpers.addToast)
  assert.equal(S.event, active)
  assert.equal(S.eventCooldown, 0)
})

test('flight pauses every active event, including timers, progress and rewards', () => {
  const S = createGameState('classic')
  const helpers = createEventHelpers(S)
  S.flight = 1
  S.speed = .22
  S.zone = { lo: .18, hi: .28 }
  for (const event of [
    { type: 'cat', stage: 'stalk', scare: 40 },
    { type: 'duet', stage: 'answer', good: 110 },
    { type: 'nap', warn: 0 },
    { type: 'gust', active: true },
    { type: 'golden', caught: false },
    { type: 'rosin', got: false },
  ]) {
    S.event = { ...event, t: 1 }
    updateEvent(S, helpers)
    assert.deepEqual(S.event, { ...event, t: 1 })
    assert.equal(S.score, 0)
  }
})

test('a fully charged celebration waits one quiet frame for an overdue event', () => {
  const S = createGameState('endless')
  S.mod = { ...S.mod, feverThreshold: 100 }
  S.crowd = 100
  S.speed = (S.zone.lo + S.zone.hi) / 2
  S.fever = 1
  S.eventCooldown = 0
  const helpers = createEventHelpers(S)
  stepScoring(S, helpers)
  assert.equal(S.fever, 0)
  assert.equal(S.stats.feverN, 0)
  assert.equal(S.crowd, 100)
  updateEvent(S, helpers)
  const active = S.event
  assert.ok(active)
  stepScoring(S, helpers)
  assert.equal(S.fever, 480)
  assert.equal(S.stats.feverN, 1)
  assert.equal(S.event, active)
})

test('leisure never enters challenge event scheduling', () => {
  const S = createGameState('leisure')
  S.eventCooldown = 0
  S.crowd = 100
  const helpers = createEventHelpers(S)
  for (let i = 1; i <= 60; i++) stepGame(S, helpers, i * 1000 / 60, true)
  assert.equal(S.event, null)
  assert.equal(S.fever, 0)
  assert.equal(S.stats.feverN, 0)
  assert.equal(S.eventCooldown, 0)
})
