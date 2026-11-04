import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setMuted } from '../src/audio/context.js'
import { STEP_MS } from '../src/game/clock.js'
import { createEventHelpers } from '../src/game/events.js'
import { tryCatch } from '../src/game/flight.js'
import { baseHud } from '../src/game/modes/hud.js'
import { stepGame } from '../src/game/simulation.js'
import { STAMPS } from '../src/game/stamps.js'
import { createGameState, resetRound, tryFly } from '../src/game/state.js'

setMuted(true)

function launch(mode = 'classic') {
  const S = createGameState(mode)
  const helpers = createEventHelpers(S)
  S.mod = { mult: 1.25 }
  S.flyCharge = 100
  assert.ok(tryFly(S, helpers))
  return { S, helpers }
}

test('the HUD and catch input share the 48 and 18 tick boundaries and scenario multiplier', () => {
  const stamp = STAMPS.find(s => s.id === 'catch')
  for (const [ticks, stage, bonus] of [
    [49, 'waiting', 0], [48, 'green', 125], [19, 'green', 125],
    [18, 'gold', 250], [1, 'gold', 250], [0, null, 0],
  ]) {
    const { S, helpers } = launch()
    S.flight = ticks
    const hud = baseHud(S)
    assert.deepEqual([hud.catchStage, hud.catchBonus, hud.fly], [stage, bonus, false])
    assert.equal(tryCatch(S, helpers), bonus > 0)
    assert.equal(S.score, 625 + bonus)
    assert.equal(S.stats.catches, Number(bonus > 0))
    assert.equal(S.stats.goldCatches, Number(stage === 'gold'))
    assert.equal(stamp.test(S), stage === 'gold')
  }
})

test('a green catch locks the reward until landing, then the event and next flight can resume', () => {
  const { S, helpers } = launch('endless')
  S.flight = 48
  S.event = { type: 'nap', t: 100, warn: 60 }
  const tick = () => stepGame(S, helpers, (S.tick + 1) * STEP_MS, true)
  assert.ok(tryCatch(S, helpers))
  for (let i = 0; i < 47; i++) tick()
  assert.deepEqual([S.flight, S.caughtAt, S.event.t], [1, 48, 100])
  assert.equal(baseHud(S).catchStage, 'caught')
  assert.equal(baseHud(S).catchBonus, 0)
  assert.equal(tryCatch(S, helpers), false)
  assert.deepEqual([S.score, S.stats.catches, S.stats.goldCatches], [750, 1, 0])
  tick()
  assert.deepEqual([S.flight, S.caughtAt, S.event.t], [0, 0, 99])
  S.flyCharge = 100
  assert.ok(tryFly(S, helpers))
  S.flight = 18
  assert.ok(tryCatch(S, helpers))
  assert.deepEqual([S.stats.flights, S.stats.catches, S.stats.goldCatches], [2, 2, 1])
})

test('practice, leisure and last-second launches offer no catch', () => {
  for (const mode of ['practice', 'leisure']) {
    const S = createGameState(mode)
    S.flight = 18
    assert.equal(baseHud(S).catchStage, null)
    assert.equal(tryCatch(S, createEventHelpers(S)), false)
    assert.equal(S.score, 0)
  }
  const { S, helpers } = launch()
  S.flight = S.timeLeft = 18
  assert.equal(baseHud(S).catchStage, null)
  assert.equal(tryCatch(S, helpers), false)
  assert.equal(S.score, 625)
  S.timeLeft++
  assert.equal(baseHud(S).catchStage, 'gold')
})

test('restarting mid-flight clears the locked catch and both counters', () => {
  const { S, helpers } = launch()
  S.flight = 1
  assert.ok(tryCatch(S, helpers))
  resetRound(S, 'classic', S.mod)
  assert.deepEqual([S.flight, S.caughtAt, S.stats.catches, S.stats.goldCatches], [0, 0, 0, 0])
  assert.equal(baseHud(S).catchStage, null)
})
