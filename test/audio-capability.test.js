import test from 'node:test'
import assert from 'node:assert/strict'
import { createCicadaVoice } from '../src/audio/cicadaVoice.js'
import { beep } from '../src/audio/sfx.js'

test('gameplay can omit the voice and effects when Web Audio is unavailable', (t) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'AudioContext', descriptor)
    else delete globalThis.AudioContext
  })
  for (const value of [undefined, class { constructor() { throw new Error('audio unavailable') } }]) {
    Object.defineProperty(globalThis, 'AudioContext', { configurable: true, value })
    assert.equal(createCicadaVoice(), null)
    assert.doesNotThrow(() => beep(500))
  }
})
