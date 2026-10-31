import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setMuted } from '../src/audio/context.js'
import { BEAT_TICKS } from '../src/game/constants.js'
import { drawFlight, drawToy } from '../src/game/draw/toy.js'
import { stepScoring } from '../src/game/scoring.js'
import { createGameState } from '../src/game/state.js'

setMuted(true)

function eyelet(S) {
  const arcs = []
  const gradient = { addColorStop() {} }
  let path
  const ctx = new Proxy({
    globalAlpha: 1,
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    beginPath() { path = null },
    arc(x, y, radius, from, to, reverse) {
      if (x !== 0 || y !== -8) return
      path = { radius, span: to - from, reverse }
      arcs.push(path)
    },
    stroke() { if (path) path.alpha = this.globalAlpha },
  }, { get: (obj, key) => obj[key] ?? (() => {}) })
  if (S.flight) drawFlight(ctx, S)
  else drawToy(ctx, S)
  return arcs
}

test('the eyelet follows the first beat in either direction and dims during grace', () => {
  for (const direction of [-1, 1]) {
    const S = createGameState('classic')
    Object.assign(S, { direction, speed: .2, zone: { lo: .14, hi: .26 }, mod: {} })
    const idle = eyelet(S)
    for (let i = 0; i < BEAT_TICKS / 2; i++) stepScoring(S, {})
    const active = eyelet(S).at(-1)
    assert.ok(active.radius > idle[0].radius)
    assert.equal(active.reverse, direction < 0)
    assert.ok(Math.abs(active.span - direction * Math.PI * 2 / 3) < 1e-9)
    S.speed = .1
    stepScoring(S, {})
    const held = eyelet(S).at(-1)
    assert.equal(held.span, active.span)
    assert.ok(held.alpha > 0 && held.alpha < active.alpha)
    S.speed = .2
    for (let i = 0; i < BEAT_TICKS / 2; i++) stepScoring(S, {})
    const before = structuredClone(S)
    const awarded = eyelet(S)
    assert.deepEqual(S, before)
    assert.equal(awarded.length, idle.length + 1)
    assert.equal(awarded.at(-1).radius, idle[0].radius)
    S.reducedMotion = true
    assert.deepEqual(eyelet(S), idle)
  }
})

test('only active challenges show partial beats, including with reduced motion', () => {
  const S = createGameState('endless')
  const idle = eyelet(S)
  S.reducedMotion = true
  S.inZoneFrames = 10
  assert.equal(eyelet(S).length, idle.length + 1)
  for (const patch of [{ broken: 60 }, { flight: 10 }, { mode: 'practice' }, { mode: 'leisure' }]) {
    assert.deepEqual(eyelet({ ...S, ...patch }), idle)
  }
})

test('the shield accent fires only when a new shield is awarded', () => {
  const S = createGameState('classic')
  Object.assign(S, { speed: .2, zone: { lo: .14, hi: .26 }, mod: { driftFrames: 900 }, combo: 7 })
  for (const accent of [true, false]) {
    for (let i = 0; i < BEAT_TICKS; i++) stepScoring(S, {})
    assert.equal(S.notes.at(-1).shieldEarned, accent)
  }
})
