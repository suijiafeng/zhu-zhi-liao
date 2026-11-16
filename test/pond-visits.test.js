import test from 'node:test'
import assert from 'node:assert/strict'
import { frogVisit } from '../src/game/environment/pondVisits.js'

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
