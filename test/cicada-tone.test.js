import test from 'node:test'
import assert from 'node:assert/strict'
import { swingTone } from '../src/audio/cicadaTone.js'
import { createGameState } from '../src/game/state.js'
import { stepPhysics } from '../src/game/physics.js'
import { stepSwing } from '../src/game/swing.js'

const spinning = {
  speed: .2, angle: -Math.PI / 2, direction: 1,
  swing: { angle: 0, rate: .2, radius: .94, lineLength: .9, pull: .04 },
}

test('顺甩、反甩每圈都只开口一次，越过角度边界时不重触发', () => {
  for (const direction of [-1, 1]) {
    let calls = 0, open = false
    for (let i = 0; i < 360; i++) {
      const a = -Math.PI / 2 + direction * i * Math.PI / 180
      const angle = Math.atan2(Math.sin(a), Math.cos(a))
      const swing = { ...spinning.swing, angle, rate: direction * .2 }
      const audible = swingTone({ ...spinning, direction, swing }).gain > .1
      if (audible && !open) calls++
      open = audible
    }
    assert.equal(calls, 1)
  }
})

test('拉力加大时摩擦声变强，松绳过圆心、掐线、断线和放飞时收声', () => {
  const taut = swingTone(spinning)
  const soft = swingTone({ ...spinning, swing: { ...spinning.swing, pull: .003 } })
  assert.ok(taut.gain > soft.gain && taut.friction > soft.friction)
  for (const state of [{ pinched: true }, { broken: 12 }, { flight: 2 },
    { swing: { ...spinning.swing, radius: .15, rate: 1 } }]) {
    assert.equal(swingTone({ ...spinning, ...state }), null)
  }
  assert.ok(swingTone({ ...spinning, swing: null, angle: 0 }).gain > .1)
})

test('静止下摆不出声，停止驱动后仍有惯性尾音，最终消音', () => {
  const state = createGameState('practice')
  for (let i = 0; i < 60; i++) {
    stepSwing(state)
    assert.equal(swingTone(state), null)
  }
  state.speed = .23
  for (let i = 0; i < 100; i++) {
    state.angle += state.speed
    stepSwing(state)
  }
  stepPhysics(state, {})
  stepSwing(state)
  assert.ok(swingTone(state)?.gain > 0)
  for (let i = 0; i < 180; i++) {
    stepPhysics(state, {})
    stepSwing(state)
  }
  assert.equal(swingTone(state), null)
})
