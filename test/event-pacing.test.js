import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState } from '../src/game/state.js'
import { createEventHelpers, maybeSpawnEvent, updateEvent } from '../src/game/events.js'
import { stepScoring } from '../src/game/scoring.js'
import { stepGame } from '../src/game/simulation.js'
import { setMuted } from '../src/audio/context.js'

setMuted(true)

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
