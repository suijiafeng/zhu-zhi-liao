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
  for (let i = 0; i < 12; i++) maybeSpawnEvent(S, helpers.addToast)
  assert.equal(S.eventCooldown, 0)
  assert.equal(S.event, null)
  assert.equal(S.fever, 90)
  assert.equal(S.flight, 9)

  S.fever = 0
  maybeSpawnEvent(S, helpers.addToast)
  assert.equal(S.event, null)
  S.flight = 0
  maybeSpawnEvent(S, helpers.addToast)
  assert.ok(S.event)
  const active = S.event
  maybeSpawnEvent(S, helpers.addToast)
  assert.equal(S.event, active)
  assert.equal(S.eventCooldown, 0)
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
