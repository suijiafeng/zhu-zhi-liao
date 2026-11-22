import test from 'node:test'
import assert from 'node:assert/strict'
import { setMuted } from '../src/audio/context.js'
import { stopEffects } from '../src/audio/sfx.js'
import { STREET_LAST_CALL_SECONDS } from '../src/audio/street.js'
import { pauseLeisure } from '../src/game/modes/leisure.js'
import { createGameState } from '../src/game/state.js'
import { stepGame } from '../src/game/simulation.js'
import { createEventHelpers } from '../src/game/events.js'

const sources = []
class MockAudioContext {
  createBuffer(_channels, length, sampleRate) {
    const samples = new Float32Array(length)
    return { sampleRate, getChannelData: () => samples }
  }
  createBufferSource() {
    return {
      connect() {}, disconnect() {},
      start() { sources.push(this) },
      stop() { this.stopped = true },
    }
  }
}

function listen(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext')
  Object.defineProperty(globalThis, 'AudioContext', { configurable: true, value: MockAudioContext })
  t.after(() => {
    stopEffects()
    setMuted(false)
    sources.length = 0
    if (descriptor) Object.defineProperty(globalThis, 'AudioContext', descriptor)
    else delete globalThis.AudioContext
  })
  const S = createGameState('leisure')
  const helpers = createEventHelpers(S)
  Object.assign(S.environment, { weather: 'clear', thunderstorm: 0 })
  function run(ticks, speed = 0) {
    for (let i = 0; i < ticks; i++) {
      S.speed = speed
      stepGame(S, helpers, S.tick * 1000 / 60, true)
    }
  }
  function call() {
    run(S.leisure.cooldown)
    run(90, .2)
    run(1)
  }
  return { S, run, call }
}

function peak(source, start, end) {
  const { sampleRate, getChannelData } = source.buffer
  return getChannelData(0).subarray(start * sampleRate, end * sampleRate)
    .reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)
}

test('两次停手后先听见掌声中的蝉声，再听完长鸣、喝彩、脚步和散场的两下掌声', t => {
  const { S, run, call } = listen(t)
  call()
  const first = sources.at(-1)
  assert.ok(peak(first, 0, .5) > peak(first, 1, 1.25))
  assert.ok(peak(first, 1, 1.25) > 0)
  first.onended()
  call()
  const second = sources.at(-1)
  assert.ok(peak(second, 0, .25) > 0)
  assert.equal(peak(second, .25, .55), 0)
  assert.ok(peak(second, .6, 1.6) > 0)
  assert.equal(peak(second, 1.65, 1.9), 0)
  assert.ok(peak(second, 1.95, 2.7) > peak(second, .6, 1.6))
  assert.ok(peak(second, 3.3, 4) > peak(second, 4.5, 5.2))
  run(Math.round(STREET_LAST_CALL_SECONDS * 60))
  assert.ok(S.leisure.echo > 0)
  assert.ok(peak(second, 5.4, 5.9) > 0)
  assert.ok(peak(second, 6.3, 6.49) > 0)
  assert.equal(peak(second, 6.5, 6.6), 0)
  assert.ok(peak(second, 6.6, 6.9) > 0)
  assert.ok(peak(second, 0, 7) < 1)
  second.onended()
  call()
  assert.equal(sources.at(-1), second)
  assert.equal(S.score, 0)
  assert.equal(S.event, null)
})

test('恶劣天气、静音和中断不消耗老街剧情，重新起甩或离场会收声', t => {
  const { S, run, call } = listen(t)
  const count = sources.length
  S.environment.weather = 'storm'
  call()
  S.environment.weather = 'clear'
  setMuted(true)
  call()
  setMuted(false)
  assert.equal(sources.length, count)
  call()
  pauseLeisure(S)
  assert.equal(sources.at(-1).stopped, true)
  assert.equal(sources.at(-1).onended, null)
  call()
  sources.at(-1).onended()
  call()
  run(1, .2)
  assert.equal(sources.at(-1).stopped, true)
  run(400)
  assert.equal(S.leisure.echo, 0)
  call()
  stopEffects()
  assert.equal(sources.at(-1).stopped, true)
  assert.equal(S.leisure.street, 1)
})
