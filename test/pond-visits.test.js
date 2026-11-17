import test from 'node:test'
import assert from 'node:assert/strict'
import { frogVisit, turtleVisit } from '../src/game/environment/pondVisits.js'
import { homeEnvironment } from '../src/game/environment/home.js'

test('晴夏里热浪散去、晚霞升起，小龟在石头上连续停留半分钟', () => {
  const sky = new Set()
  let last
  for (let t = 81; t <= 110; t += .25) {
    const scene = homeEnvironment(t, 1)
    assert.equal(scene.life, 'turtle')
    assert.ok(scene.lifeDuration >= 30)
    if (last) assert.ok(Math.abs(scene.lifeAge - last.lifeAge - .25) < 1e-8)
    if (t > 83 && t < 109) assert.equal(scene.lifeAlpha, 1)
    sky.add(scene.skyEvent)
    last = scene
  }
  assert.deepEqual(sky, new Set(['heatHaze', null, 'fieryClouds']))
  assert.equal(homeEnvironment(113, 1).life, 'bat')
})

test('a frog peeks, kicks onto the pad, calls, dives and peeks once more before leaving', () => {
  for (const duration of [4, 9.375, 10.9375]) {
    const frames = Array.from({ length: Math.ceil(duration * 24) }, (_, i) => frogVisit(i / 24, duration))
    const jump = frames.findIndex(f => f.kick > .95)
    const dive = frames.findIndex(f => f.kick < -.95)
    const splash = frames.findIndex(f => f.splashAge >= 0)
    const peeks = f => f.u === 1 && f.sink < 25
    assert.ok(frames[0].sink > 36 && frames.slice(0, jump).some(peeks))
    assert.ok(jump > 0 && dive > jump && splash > dive)
    assert.ok(frames.slice(jump, dive).some(f => f.u === 0 && f.puff > .9))
    assert.ok(frames[splash].sink > 36 && frames.slice(splash).some(peeks))
    assert.ok(frames.at(-1).sink > 36)
  }
})

test('a turtle reaches up, settles and basks, then tucks in before sliding into the water', () => {
  for (const duration of [4, 7, 30.625]) {
    const frames = Array.from({ length: Math.ceil(duration * 24) }, (_, i) => turtleVisit(i / 24, duration))
    assert.ok(frames.some(f => f.climb > .3 && f.stretch > .85))
    const bask = frames.filter(f => !f.climb && !f.tuck)
    assert.ok(bask.some(f => f.stretch > .85))
    assert.ok(bask.some(f => f.shift > .9))
    assert.ok(frames.every(f => !f.slide || (f.tuck === 1 && f.stretch === 0)))
    assert.ok(frames.some(f => f.slide > 0 && f.slide < 1 && f.splashAge > 0))
    assert.equal(frames.at(-1).slide, 1)
  }
})
