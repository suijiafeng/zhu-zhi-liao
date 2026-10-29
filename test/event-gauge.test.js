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

function spawn(roll, mode = 'classic') {
  const S = createGameState(mode)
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

test('nap meter directs quiet participants and noisy participants, then restores the regular hint on success or failure', () => {
  for (const success of [true, false]) {
    const { S, helpers } = spawn(.22)
    assert.equal(S.event.type, 'nap')
    S.speed = .2
    assert.equal(gauge(S), '打盹中 · 放慢或按住掐线')
    S.pinched = success
    assert.equal(gauge(S), success ? '老爷爷打盹 · 保持安静' : '打盹中 · 放慢或按住掐线')
    for (let i = 0; i < 240 && S.event; i++) updateEvent(S, helpers)
    assert.equal(S.event, null)
    assert.equal(S.stats.naps, success ? 1 : 0)
    S.pinched = false
    assert.equal(gauge(S), '完美节奏！保持住')
  }
  const { S } = spawn(.22)
  S.speed = .08
  assert.equal(gauge(S), '老爷爷打盹 · 保持安静')
})

test('duet call and answer are distinct: call does not require silence, answer needs the unpinched green zone', () => {
  for (const success of [true, false]) {
    const { S, helpers } = spawn(.4)
    assert.equal(S.event.type, 'duet')
    S.speed = .2
    assert.equal(gauge(S), '野蝉起调 · 等轮到你')
    for (let i = 0; i < 90 && S.event.stage === 'call'; i++) updateEvent(S, helpers)
    assert.equal(S.event.stage, 'answer')
    assert.equal(gauge(S), '轮到你 · 稳住绿区')
    S.pinched = !success
    if (!success) assert.equal(gauge(S), '轮到你 · 松开掐线，回绿区')
    for (let i = 0; i < 200 && S.event; i++) updateEvent(S, helpers)
    assert.equal(S.event, null)
    assert.equal(S.stats.duets, success ? 1 : 0)
    S.pinched = false
    assert.equal(gauge(S), '完美节奏！保持住')
  }
})

test('other event hints exist only during actionable stages', () => {
  let { S, helpers } = spawn(.6)
  assert.equal(S.event.type, 'gust')
  assert.equal(gauge(S), '阵风来了 · 按住掐线')
  S.pinched = true
  assert.equal(gauge(S), '阵风中 · 保持掐线')
  for (let i = 0; i < 60; i++) updateEvent(S, helpers)
  assert.equal(S.event.active, false)
  assert.equal(gauge(S), '掐线中 · 蝉哑了')
  ;({ S, helpers } = spawn(.99))
  assert.equal(gauge(S), '松香出现 · 稳住绿区')
  S.speed = .2; updateEvent(S, helpers)
  assert.equal(S.event, null)
  ;({ S, helpers } = spawn(.05))
  assert.equal(gauge(S), '金蝉飞过 · 稳住绿区')
  S.speed = .2; updateEvent(S, helpers)
  assert.equal(S.event.caught, true)
  assert.equal(gauge(S), '完美节奏！保持住')
  ;({ S, helpers } = spawn(.75))
  assert.equal(gauge(S), '冲进橙区吓走野猫！')
  S.speed = .33
  for (let i = 0; i < 80; i++) updateEvent(S, helpers)
  assert.equal(S.event.stage, 'flee')
  assert.equal(gauge(S), '稍慢一点，回到绿区')
})

test('challenge danger and broken line override event tips, while practice and leisure remain unchanged', () => {
  const { S } = spawn(.22, 'endless')
  S.survived = 3600
  S.pinched = true
  S.speed = breakThreshold(S) + .01
  assert.equal(gauge(S), '太快了，线要断！')
  S.broken = 1
  assert.equal(gauge(S), '线断了，正在重新系线')
  S.broken = 0; S.speed = 0; S.flight = 50
  assert.equal(gauge(S), '飞天表演中——哇！')
  const practice = createGameState('practice')
  practice.event = S.event; practice.pinched = true
  assert.equal(gauge(practice), '掐线中 · 蝉哑了')
  const leisure = createGameState('leisure')
  leisure.event = S.event
  assert.equal(gauge(leisure), '绕着竹棒慢慢甩')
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
      if (S.pinched) assert.equal(gauge(S), '松开掐线，甩进橙区')
      if (S.speed > upper) assert.equal(gauge(S), '太快了，线要断！')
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
