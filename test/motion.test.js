import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canShakeToFly, createMotionPermissionRequest, hasTouchInput, motionEnabled, requiresMotionPermission } from '../src/game/motion.js'

test('touch is checked independently of the browser permission API', () => {
  const Motion = { requestPermission: () => 'granted' }
  assert.equal(requiresMotionPermission(Motion), true)
  assert.equal(requiresMotionPermission(null), false)
  assert.equal(hasTouchInput({ navigator: { maxTouchPoints: 0 }, matchMedia: () => ({ matches: false }) }), false)
  assert.equal(hasTouchInput({ navigator: { maxTouchPoints: 2 } }), true)
  assert.equal(hasTouchInput({ matchMedia: () => ({ matches: true }) }), true)
  assert.equal(motionEnabled('idle', Motion), false)
  assert.equal(motionEnabled('denied', Motion), false)
  assert.equal(motionEnabled('granted', Motion), true)
  assert.equal(motionEnabled('idle', null), true)
})

test('permission is requested only by an explicit choice and concurrent or granted requests do not repeat', async () => {
  let calls = 0, resolve
  const states = []
  const Motion = { requestPermission() { calls++; return new Promise(r => { resolve = r }) } }
  const request = createMotionPermissionRequest(s => states.push(s), () => Motion)
  assert.equal(calls, 0)
  const first = request()
  assert.equal(calls, 1)
  assert.equal(await request(), 'pending')
  resolve('granted')
  assert.equal(await first, 'granted')
  assert.equal(await request(), 'granted')
  assert.equal(calls, 1)
  assert.deepEqual(states, ['pending', 'granted'])
})

test('denial or rejection permits explicit retry but has no automatic retry', async () => {
  let calls = 0
  const states = []
  const Motion = { requestPermission() { calls++; return calls === 1 ? 'denied' : calls === 2 ? Promise.reject(Error('denied')) : 'granted' } }
  const request = createMotionPermissionRequest(s => states.push(s), () => Motion)
  assert.equal(await request(), 'denied')
  assert.equal(calls, 1)
  await new Promise(r => setTimeout(r, 10))
  assert.equal(calls, 1)
  assert.equal(await request(), 'denied')
  assert.equal(await request(), 'granted')
  assert.deepEqual(states, ['pending', 'denied', 'pending', 'denied', 'pending', 'granted'])
  const unavailable = createMotionPermissionRequest(() => assert.fail('no permission API'), () => null)
  assert.equal(await unavailable(), 'idle')
})

test('a shake can only consume a ready flight in a visible playing round', () => {
  const state = { mode: 'classic', flyCharge: 100, flight: 0, broken: 0 }
  assert.equal(canShakeToFly(state, 'playing', false), true)
  assert.equal(canShakeToFly(state, 'ready', false), false)
  assert.equal(canShakeToFly(state, 'playing', true), false)
  for (const overrides of [{ flyCharge: 99.9 }, { flight: 10 }, { broken: 1 }, { mode: 'leisure' }, { mode: 'practice', practice: { step: 3 } }]) {
    assert.equal(canShakeToFly({ ...state, ...overrides }, 'playing', false), false)
  }
  assert.equal(canShakeToFly({ ...state, mode: 'practice', practice: { step: 4 } }, 'playing', false), true)
})
