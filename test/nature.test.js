import test from 'node:test'
import assert from 'node:assert/strict'
import { allScenes } from '../scripts/scenes.mjs'
import { skyEvents } from '../src/game/environment/nature.js'
import { vegetation } from '../src/game/environment/vegetation.js'
import { wildlife } from '../src/game/environment/wildlife.js'
import { stepReactions } from '../src/game/environment/interactions.js'
import { celestialPosition } from '../src/game/draw/sky.js'
import { projectReactions } from '../src/game/draw/reactions.js'
import { rodPose } from '../src/game/rod.js'
import { createGameState, resetRound, updateLayout } from '../src/game/state.js'

test('each nature item is reachable and later choices respect earlier conditions', () => {
  const seen = new Set()
  let spring = false
  for (const s of allScenes([{ id: 'plain' }])) {
    for (const id of [s.skyEvent, s.waterside, s.life]) if (id) seen.add(id)
    if (s.skyEvent === 'rainbow' && s.waterside === 'eaveDrips' && s.life === 'swallow') spring = true
    if (s.skyEvent === 'sunshower') {
      assert.ok(s.rain > 0)
      assert.ok(!['dragonfly', 'turtle', 'butterfly'].includes(s.life))
    }
    if (s.skyEvent === 'meteorShower') {
      assert.ok(s.night && s.weather === 'clear' && ['new', 'crescent', 'waningCrescent'].includes(s.moonPhase))
    }
    if (s.waterside === 'shoreIce') {
      assert.ok(s.season === 'winter' && s.temperature < 0)
      assert.ok(!['ducks', 'koi', 'frog', 'egret', 'turtle'].includes(s.life))
    }
    if (['storm', 'hail', 'thunderstorm', 'blizzard'].includes(s.weather)) {
      assert.equal(s.life, null)
      assert.equal(s.shelter, 1)
    }
  }
  const catalog = [...skyEvents, ...vegetation, ...wildlife]
  assert.equal(seen.size, catalog.length)
  for (const item of catalog) assert.ok(seen.has(item.id), item.id)
  assert.ok(spring)
})

test('ducklings only swim in warm, still water during spring or summer daylight', () => {
  const ducks = wildlife.find(item => item.id === 'ducks')
  const lake = { season: 'spring', hour: 6, weather: 'clear', waterId: 'lake', waterTemperature: 15, windStrength: .2 }
  assert.ok(ducks.when(lake))
  assert.ok(ducks.when({ ...lake, season: 'summer', waterId: 'stream', weather: 'rain', rain: .58 }))
  for (const change of [
    { season: 'autumn' }, { season: 'winter' }, { hour: 5 }, { hour: 18 }, { waterTemperature: 14 },
    { waterId: 'river' }, { waterId: 'sea' }, { windStrength: .8 }, { weather: 'storm', rain: 1 }, { waterside: 'shoreIce' },
  ]) assert.equal(ducks.when({ ...lake, ...change }), false)
})

test('a crescent faces the setting or rising sun and a new moon casts no reflections', () => {
  const at = (hour, moonPhase) => celestialPosition({ hour, moonPhase, cloudCover: .1, w: 1000, shore: 800 })
  assert.ok(at(19, 'crescent').x > at(19, 'full').x)
  const dawn = at(5, 'waningCrescent')
  assert.ok(dawn.waning && dawn.visibility > 0 && dawn.x < at(5, 'full').x)
  assert.equal(at(5, 'crescent').visibility, 0)
  assert.equal(at(23, 'new').visibility, 0)
  assert.equal(at(12, 'new').light, 1)
  assert.deepEqual(['new', 'crescent', 'half', 'gibbous', 'full'].map(phase => at(20, phase).light),
    [0, .18, .5, .76, 1])
  assert.equal(at(12, 'new').visibility, 1)
})

test('steady turns attract visitors, a flight or snap startles them without a stopping call', () => {
  const S = createGameState('classic')
  const spin = () => {
    S.speed = .2
    for (let i = 0; i < 120; i++) stepReactions(S)
  }
  S.environment = { temperature: 27, rain: 0, hail: 0 }
  spin()
  assert.equal(S.reactions.steady, 1)
  S.speed = 0
  assert.equal(stepReactions(S), true)
  assert.equal(stepReactions(S), false)
  spin()
  S.speed = 0
  assert.equal(stepReactions(S), false)
  spin()
  S.reactions.replyCooldown = 0
  S.pinched = true
  assert.equal(stepReactions(S), false)
  S.pinched = false
  for (const field of ['flight', 'broken']) {
    spin()
    S.reactions.replyCooldown = 0
    S[field] = 10
    assert.equal(stepReactions(S), false)
    assert.equal(S.reactions.scare, 1)
    assert.equal(S.reactions.stop, 0)
    S[field] = 0
  }
  resetRound(S, 'practice')
  assert.equal(S.reactions.scare, 0)
  spin()
  S.speed = 0
  assert.equal(stepReactions(S), false)
})

test('the landing point uses the rod tip and the playfield safe area', () => {
  const S = createGameState()
  for (const [w, h] of [[390, 844], [1280, 800]]) {
    updateLayout(S, w, h)
    const { eye } = rodPose(S)
    const { cx, cy, w: width, h: height } = S.layout
    const view = { top: .06, height: .9 }
    const point = projectReactions(S, 1, { w, h }, view)
    assert.ok(Math.abs(point.tipX - w * (cx + eye.x) / width) < 1e-6)
    assert.ok(Math.abs(point.tipY - h * (.06 + .9 * (cy + eye.y) / height)) < 1e-6)
  }
})
