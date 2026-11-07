import test from 'node:test'
import assert from 'node:assert/strict'
import { environmentAt, describeEnvironment } from '../src/game/environment.js'
import { celestialPosition } from '../src/game/draw/sky.js'
import { createGameState, resetRound } from '../src/game/state.js'
import { stepGame } from '../src/game/simulation.js'
import { stepScoring } from '../src/game/scoring.js'
import { MODS } from '../src/game/scenarios.js'

test('one day per season, one year per classic round', () => {
  for (const mode of [undefined, 'classic', 'endless', 'practice', 'leisure']) {
    const day = mode === 'classic' ? 15 : 30
    const phases = [0, 1, 2, 3, 4].map(i => environmentAt(i * day, mode))
    assert.deepEqual(phases.map(p => p.season), ['spring', 'summer', 'autumn', 'winter', 'spring'])
    assert.deepEqual(phases[4], phases[0])
    for (const mod of MODS) {
      assert.deepEqual(environmentAt(day * 4, mode, mod), environmentAt(0, mode, mod))
    }
  }
})

test('daylight and weather stay continuous through midnight and seasonal boundaries', () => {
  const fields = ['darkness', 'rain', 'snow', 'fog', 'windStrength', 'cloudCover']
  const kinds = new Set()
  let last = environmentAt(0, 'classic')
  for (let tick = 1; tick <= 3600; tick++) {
    const scene = environmentAt(tick / 60, 'classic')
    kinds.add(scene.weather)
    for (const key of fields) {
      assert.ok(scene[key] >= 0 && scene[key] <= 1)
      assert.ok(Math.abs(last[key] - scene[key]) < .03, key)
    }
    assert.ok(scene.hour >= 0 && scene.hour < 24)
    if (scene.season !== last.season) {
      assert.equal(last.nextSeason, scene.season)
      assert.ok(last.seasonMix > .99 && scene.seasonMix === 0)
      assert.equal(scene.darkness, 1)
    }
    if (scene.snow) assert.equal(scene.season, 'winter')
    last = scene
  }
  assert.deepEqual(kinds, new Set(['clear', 'rain', 'storm', 'wind', 'snow', 'fog', 'cloudy']))
})

test('the sun rises on the left and sets on the right, out of sight at both handoffs', () => {
  const at = hour => celestialPosition({ hour, cloudCover: 0, w: 1000, shore: 800 })
  assert.equal(at(6).visibility, 0)
  assert.equal(at(18).visibility, 0)
  assert.ok(at(7).x < at(12).x && at(12).x < at(17).x)
  assert.ok(at(7).y > at(12).y && at(12).y < at(17).y)
  assert.equal(at(0).night, true)
  assert.equal(at(12).night, false)
})

test('round resets restore the opening scene and reduced motion holds it still', () => {
  const S = createGameState('leisure')
  resetRound(S, 'leisure', MODS.find(m => m.id === 'moon'))
  assert.equal(describeEnvironment(S.environment), '秋 · 夜晚 · 晴')
  S.reducedMotion = true
  const initial = S.environment
  stepGame(S, {}, 16, true)
  assert.equal(S.environment, initial)
  resetRound(S, 'leisure', MODS.find(m => m.id === 'rain'))
  assert.equal(describeEnvironment(S.environment), '夏 · 入夜 · 细雨')
  S.reducedMotion = false
  stepGame(S, {}, 32, true)
  assert.deepEqual(S.environment, environmentAt(1 / 60, 'leisure', S.mod))
})

test('thunder and lightning timers only advance in the rain', () => {
  const S = createGameState()
  resetRound(S, 'classic', { id: 'thunder', thunder: true, lightning: true })
  S.thunderTimer = S.lightningTimer = 10
  stepScoring(S, {})
  assert.deepEqual([S.thunderTimer, S.lightningTimer], [9, 9])
  S.environment = environmentAt(5, 'classic', S.mod)
  stepScoring(S, {})
  assert.deepEqual([S.thunderTimer, S.lightningTimer], [9, 9])
})
