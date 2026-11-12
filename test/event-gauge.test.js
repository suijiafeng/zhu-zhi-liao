import { test } from 'node:test'
import assert from 'node:assert/strict'
import { STAMPS } from '../src/game/stamps.js'
import { createGameState } from '../src/game/state.js'
import { createEventHelpers, maybeSpawnEvent, updateEvent } from '../src/game/events.js'
import { drawFrame } from '../src/game/draw/scene.js'
import { breakThreshold } from '../src/game/physics.js'
import { setMuted } from '../src/audio/context.js'

setMuted(true)

function gauge(S, observe = {}) {
  let message
  const gradient = { addColorStop() {} }
  const ctx = new Proxy({
    ...observe,
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    fillText(text, _x, y) { if (y === S.layout.h - (S.mode === 'leisure' ? 93 : 92)) message = text },
  }, { get: (t, k) => t[k] ?? (() => {}), set(t, k, v) { t[k] = v; return true } })
  drawFrame(ctx, S)
  return message
}

function spawn(roll, mode = 'classic', weather = 'clear') {
  const S = createGameState(mode)
  S.environment.weather = weather
  S.mod = { id: 'plain' }
  S.zone = { lo: .14, hi: .26 }
  S.eventCooldown = 0
  const helpers = createEventHelpers(S)
  const original = Math.random
  try {
    Math.random = () => roll
    maybeSpawnEvent(S, helpers.addToast)
  } finally {
    Math.random = original
  }
  return { S, helpers }
}

test('severe weather replaces animal encounters without skipping an event or a nap', () => {
  for (const weather of ['storm', 'thunderstorm', 'blizzard', 'hail']) {
    for (const [roll, kind] of [[.05, 'rosin'], [.22, 'nap'], [.4, 'gust'], [.75, 'rosin']]) {
      const { S } = spawn(roll, 'classic', weather)
      assert.equal(S.event.type, kind, weather)
    }
  }
})

test('leisure switches from a treetop reply to a distant echo in severe weather', () => {
  const S = createGameState('leisure')
  for (const [weather, cue, reply] of [
    ['rain', '停一停，听树梢', '树梢有回应'],
    ['thunderstorm', '停一停，听回声', '远处传来回声'],
  ]) {
    S.environment.weather = weather
    S.leisure.armed = true
    S.leisure.echo = 0
    assert.equal(gauge(S), cue)
    S.leisure.armed = false
    S.leisure.echo = 60
    assert.equal(gauge(S), reply)
  }
})

test('nap meter directs quiet participants and noisy participants, then clears the hint on success or failure', () => {
  for (const success of [true, false]) {
    const { S, helpers } = spawn(.22)
    assert.equal(S.event.type, 'nap')
    S.speed = .2
    assert.equal(gauge(S), '放慢或按住掐线')
    S.pinched = success
    assert.equal(gauge(S), success ? '保持安静' : '放慢或按住掐线')
    for (let i = 0; i < 240 && S.event; i++) updateEvent(S, helpers)
    assert.equal(S.event, null)
    assert.equal(S.stats.naps, success ? 1 : 0)
    S.pinched = false
    assert.equal(gauge(S), undefined)
  }
  const { S } = spawn(.22)
  S.speed = .08
  assert.equal(gauge(S), '保持安静')
})

test('duet call and answer are distinct: call does not require silence, answer needs the unpinched green zone', () => {
  for (const success of [true, false]) {
    const { S, helpers } = spawn(.4)
    assert.equal(S.event.type, 'duet')
    S.speed = .2
    assert.equal(gauge(S), '先听三声')
    for (let i = 0; i < 90 && S.event.stage === 'call'; i++) updateEvent(S, helpers)
    assert.equal(S.event.stage, 'answer')
    assert.equal(gauge(S), '接唱 · 稳住绿区')
    S.pinched = !success
    if (!success) assert.equal(gauge(S), '接唱 · 松开掐线，回绿区')
    for (let i = 0; i < 200 && S.event; i++) updateEvent(S, helpers)
    assert.equal(S.event, null)
    assert.equal(S.stats.duets, success ? 1 : 0)
    S.pinched = false
    assert.equal(gauge(S), undefined)
  }
})

test('other event hints exist only during actionable stages', () => {
  let { S, helpers } = spawn(.6)
  assert.equal(S.event.type, 'gust')
  assert.equal(gauge(S), '按住掐线')
  S.pinched = true
  assert.equal(gauge(S), '先别松开')
  for (let i = 0; i < 60; i++) updateEvent(S, helpers)
  assert.equal(S.event.active, false)
  assert.equal(gauge(S), '松开掐线')
  S.pinched = false
  assert.equal(gauge(S), '借风 · 绿区一拍')
  ;({ S, helpers } = spawn(.99))
  assert.equal(gauge(S), '蹭松香 · 稳住绿区')
  S.speed = .2; updateEvent(S, helpers)
  assert.equal(S.event, null)
  ;({ S, helpers } = spawn(.05))
  assert.equal(gauge(S), '接金蝉 · 稳住绿区')
  S.speed = .2; updateEvent(S, helpers)
  assert.equal(S.event.caught, true)
  assert.equal(gauge(S), undefined)
  ;({ S, helpers } = spawn(.75))
  assert.equal(gauge(S), '稳住亮橙区')
  S.speed = .33
  for (let i = 0; i < 80; i++) updateEvent(S, helpers)
  assert.equal(S.event.stage, 'flee')
  assert.equal(gauge(S), '慢一点，回绿区')
})

test('challenge danger and broken line override event tips, while practice and leisure remain unchanged', () => {
  const { S } = spawn(.22, 'endless')
  S.survived = 3600
  S.pinched = true
  S.speed = breakThreshold(S) + .01
  assert.equal(gauge(S), '线太紧，慢一点')
  S.broken = 1
  assert.equal(gauge(S), '本场结束')
  S.broken = 0; S.speed = 0; S.flight = 50
  assert.equal(gauge(S), '放飞中')
  const practice = createGameState('practice')
  practice.event = S.event; practice.pinched = true
  assert.equal(gauge(practice), '先松开掐线')
  const leisure = createGameState('leisure')
  leisure.event = S.event
  assert.equal(gauge(leisure), '慢慢画圈')
})

test('a cat only reacts to the sounding toy in the orange band, including both safe edges', () => {
  for (const mode of ['classic', 'endless']) {
    const { S, helpers } = spawn(.75, mode)
    S.survived = 3600
    const upper = breakThreshold(S)
    assert.ok(upper > .32)
    for (const speed of [.32, upper]) {
      S.speed = speed
      updateEvent(S, helpers)
    }
    assert.equal(S.event.scare, 2)
    for (const patch of [{ speed: .319 }, { speed: upper + .001 }, { speed: .33, pinched: true },
      { speed: .33, broken: 1 }, { speed: .33, flight: 1 }]) {
      Object.assign(S, { pinched: false, broken: 0, flight: 0 }, patch)
      if (S.pinched) assert.equal(gauge(S), '松开掐线，进亮橙区')
      if (S.speed > upper) assert.equal(gauge(S), '线太紧，慢一点')
      const before = S.event.scare
      updateEvent(S, helpers)
      assert.equal(S.event.scare, S.flight ? before : Math.max(0, before - .4))
    }
    Object.assign(S, { flight: 0, speed: .33 })
    for (let i = 0; i < 80; i++) updateEvent(S, helpers)
    assert.equal(S.stats.cats, 1)
  }
})

test('duet full bar, award and stamp agree at exactly 111 green ticks', () => {
  for (const ticks of [109, 110, 111, 112]) {
    const { S, helpers } = spawn(.4)
    while (S.event.stage === 'call') updateEvent(S, helpers)
    S.speed = .2
    for (let i = 0; i < ticks; i++) updateEvent(S, helpers)
    S.pinched = true
    const passed = ticks >= 111
    const checkMeter = () => {
      let fill
      gauge(S, { fillRect(x, y, width, height) {
        if (x === 34 && y === 186 && height === 6) fill = { width, color: this.fillStyle }
      } })
      assert.deepEqual(fill, { width: 52 * Math.min(1, ticks / 111), color: passed ? '#5aaa5a' : '#f2b632' })
    }
    checkMeter()
    while (S.event.t > 1) updateEvent(S, helpers)
    checkMeter()
    updateEvent(S, helpers)
    assert.equal(S.stats.duets, passed ? 1 : 0)
    assert.equal(S.score, passed ? 250 : 0)
    assert.equal(STAMPS.find(stamp => stamp.id === 'duet').test(S), passed)
  }
})
