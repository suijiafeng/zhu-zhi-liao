import test from 'node:test'
import assert from 'node:assert/strict'
import { roundEnvironment, describeEnvironment } from '../src/game/environment.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { currents } from '../src/game/environment/water.js'
import { isSevereWeather, thunderPhase, weatherTypes } from '../src/game/environment/weather.js'
import { periods } from '../src/game/environment/time.js'
import { celestialPosition } from '../src/game/draw/sky.js'
import { createGameState, resetRound, updateLayout } from '../src/game/state.js'
import { createEventHelpers } from '../src/game/events.js'
import { stepGame } from '../src/game/simulation.js'
import { stepScoring } from '../src/game/scoring.js'
import { MODS } from '../src/game/scenarios.js'

test('home keeps a continuous five-minute cycle across all four seasons', () => {
  const phases = [0, 75, 150, 225, 300].map(t => homeEnvironment(t))
  assert.deepEqual(phases.map(p => p.season), ['spring', 'summer', 'autumn', 'winter', 'spring'])
  assert.equal(phases[4].hour, phases[0].hour)
  assert.notEqual(phases[4].skyEvent, phases[0].skyEvent)
  assert.notEqual(phases[4].plantSeed, phases[0].plantSeed)
  let last = phases[0]
  for (let tick = 1; tick <= 300 * 30; tick++) {
    const scene = homeEnvironment(tick / 30)
    for (const field of ['darkness', 'rain', 'snow', 'hail', 'fog', 'windStrength', 'cloudCover', 'thunderstorm', 'blizzard']) {
      assert.ok(scene[field] >= 0 && scene[field] <= 1)
      assert.ok(Math.abs(last[field] - scene[field]) < .03, field)
    }
    if (scene.blizzard) assert.ok(scene.season === 'winter' && scene.snow === 1 && !scene.life)
    if (scene.thunderstorm) assert.ok(scene.season === 'summer' && scene.rain >= .58 && !scene.life)
    assert.ok(Math.abs(scene.shelter - last.shelter) < .035)
    if (isSevereWeather(scene.weather)) {
      assert.equal(scene.shelter, 1)
      assert.equal(scene.life, null)
    }
    if (scene.season !== last.season) {
      assert.equal(last.nextSeason, scene.season)
      assert.ok(last.seasonMix > .99 && scene.seasonMix === 0)
      assert.equal(scene.darkness, 1)
    }
    last = scene
  }
})

test('the summer storm reaches its lightning beat and winter snow turns into a blizzard', () => {
  for (const [leaving, back] of [[92.2, 116.25], [242.2, 257]]) {
    const retreat = homeEnvironment(leaving)
    const returning = homeEnvironment(back)
    assert.ok(retreat.shelter > 0 && retreat.shelter < 1 && !retreat.returning)
    assert.ok(returning.shelter > 0 && returning.shelter < 1 && returning.returning)
  }
  const summer = homeEnvironment(106)
  assert.equal(summer.thunderstorm, 1)
  assert.equal(thunderPhase(summer.weatherTick), 0)
  assert.equal(thunderPhase(119), -1)
  assert.equal(thunderPhase(120 + 480), 0)
  const winter = homeEnvironment(246.875)
  assert.equal(winter.blizzard, 1)
  assert.equal(winter.waterside, 'bambooSnow')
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

test('every mode keeps the opening scene through play, resize and resume, then changes on restart', () => {
  for (const mode of ['classic', 'endless', 'practice', 'leisure']) {
    const S = createGameState(mode)
    const initial = S.environment
    const helpers = createEventHelpers(S)
    for (const tick of [1, 900, 1800, 3500]) {
      S.tick = tick
      stepGame(S, helpers, tick * 1000 / 60, true)
      S.reducedMotion = !S.reducedMotion
      updateLayout(S, 390, 844)
      assert.equal(S.environment, initial)
    }
    resetRound(S, mode, S.mod)
    assert.notEqual(describeEnvironment(S.environment), describeEnvironment(initial))
    const next = createGameState('practice', S.environment)
    assert.notEqual(next.environment.season, S.environment.season)
  }
})

test('seasonal weather and river conditions stay natural without consuming gameplay randomness', () => {
  const weather = new Set(), times = new Set()
  const plain = MODS.find(m => m.id === 'plain')
  let previous = { visualSeed: 483 }
  const original = Math.random
  try {
    Math.random = () => assert.fail('scene consumed gameplay randomness')
    for (let i = 0; i < 3000; i++) {
      const scene = roundEnvironment(plain, previous)
      assert.notEqual(scene.season, previous.season)
      assert.notEqual(scene.period, previous.period)
      assert.notEqual(scene.weather, previous.weather)
      assert.ok(scene.windStrength >= 0 && scene.windStrength <= 1)
      assert.ok(currents[scene.waterId])
      if (scene.snow) assert.equal(scene.season, 'winter')
      if (scene.hail) {
        assert.ok(['spring', 'summer'].includes(scene.season))
        assert.ok(['noon', 'afternoon', 'dusk'].includes(scene.period))
      }
      if (scene.weather === 'storm' || scene.weather === 'thunderstorm') {
        assert.notEqual(scene.season, 'winter')
        assert.ok(scene.rain === 1 && scene.windStrength > .6)
      }
      if (scene.weather === 'thunderstorm') {
        assert.equal(scene.thunderstorm, 1)
        assert.equal(scene.season, 'summer')
        assert.ok(['afternoon', 'dusk', 'evening', 'night'].includes(scene.period))
      }
      if (scene.weather === 'blizzard') {
        assert.equal(scene.blizzard, 1)
        assert.ok(scene.snow === 1 && scene.temperature <= 0 && scene.windStrength > .7)
      }
      if (scene.blizzard || scene.thunderstorm) {
        assert.ok(['river', 'sea'].includes(scene.waterId))
        assert.ok(scene.humidity >= .92 && !scene.afterRain)
      }
      if (scene.weather === 'fog') {
        assert.ok(scene.hour <= 10 && scene.windStrength < .1)
        assert.ok(['lake', 'stream'].includes(scene.waterId))
      }
      weather.add(scene.weather)
      times.add(scene.period)
      previous = scene
    }
  } finally {
    Math.random = original
  }
  assert.deepEqual(weather, new Set(Object.keys(weatherTypes)))
  assert.deepEqual(times, new Set(Object.keys(periods)))
})

test('every theme has several compatible scenes, even when drawn back to back', () => {
  for (const mod of MODS) {
    let previous = roundEnvironment(mod, { visualSeed: 90 })
    for (let i = 0; i < 30; i++) {
      const scene = roundEnvironment(mod, previous)
      assert.notEqual(describeEnvironment(scene), describeEnvironment(previous), mod.id)
      if (mod.id === 'moon') assert.ok(scene.season === 'autumn' && scene.night && scene.fullMoon && scene.weather === 'clear')
      if (mod.id === 'rain') assert.ok(scene.night && scene.rain > .5)
      if (mod.id === 'night') assert.ok(scene.season === 'summer' && scene.night && scene.rain === 0)
      if (mod.thunder || mod.lightning) assert.equal(scene.weather, 'storm')
      if (currents[mod.id]) assert.equal(scene.waterId, mod.id)
      previous = scene
    }
  }
})

test('thunder and lightning timers only advance in the rain', () => {
  const S = createGameState()
  resetRound(S, 'classic', { id: 'thunder', thunder: true, lightning: true })
  S.thunderTimer = S.lightningTimer = 10
  stepScoring(S, {})
  assert.deepEqual([S.thunderTimer, S.lightningTimer], [9, 9])
  S.environment = roundEnvironment({ id: 'sun' })
  stepScoring(S, {})
  assert.deepEqual([S.thunderTimer, S.lightningTimer], [9, 9])
})
