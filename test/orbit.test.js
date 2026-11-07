import { test } from 'node:test'
import assert from 'node:assert/strict'
import { beginSpinPointer, consumeSpin, endSpinPointer, moveSpinPointer } from '../src/game/clock.js'
import { flightPosition } from '../src/game/draw/toy.js'
import { stepPhysics } from '../src/game/physics.js'
import { rodPose } from '../src/game/rod.js'
import { createGameState, updateLayout } from '../src/game/state.js'
import { stepSwing } from '../src/game/swing.js'

function point(x, y) {
  return { angle: Math.atan2(y, x), distance: Math.hypot(x, y) }
}

test('either hand direction accelerates the same orbit and release lets it coast', () => {
  for (const [w, h, reduced] of [[390, 844, false], [844, 390, false], [1280, 720, false], [390, 844, true]]) {
    const S = createGameState('practice')
    const { cy, hangLength, orbitY } = updateLayout(S, w, h)
    S.reducedMotion = reduced
    const tick = () => {
      consumeSpin(S, S.tick++)
      stepPhysics(S, {})
      stepSwing(S)
    }
    beginSpinPointer(S, 1, point(135, 0))
    for (const [rx, ry, direction] of [[135, 60, 1], [60, 135, 1], [60, 135, -1], [135, 60, -1], [60, 135, 1]]) {
      let width = 0, height = 0, winding = 0, lastAngle, target = 0
      for (let i = 1; i <= 180; i++) {
        const a = direction * i * Math.PI / 45
        moveSpinPointer(S, 1, point(rx * Math.cos(a), ry * Math.sin(a)), S.tick)
        tick()
        if (i < 90) continue
        const { dx, dy } = rodPose(S)
        const x = S.cicX - dx, y = S.cicY - dy
        width = Math.max(width, Math.abs(x))
        height = Math.max(height, Math.abs(y))
        if (i > 90) target += S.speed
        const angle = Math.atan2(y, x)
        const delta = angle - (lastAngle ?? angle)
        winding += Math.atan2(Math.sin(delta), Math.cos(delta))
        lastAngle = angle
        assert.ok(cy + S.cicY < S.layout.h - 215)
      }
      assert.equal(S.direction, 1)
      // 对比第二圈内的实际绕行角和累积转速，允许透视投影和绳摆产生相位差。
      assert.ok(winding > 2 * Math.PI)
      assert.ok(Math.abs(winding - target) < Math.PI / 2)
      assert.ok(width > height)
    }
    endSpinPointer(S, 1)
    const release = S.angle
    for (let i = 0; i < 60; i++) tick()
    assert.ok(S.angle - release > 2 * Math.PI)
    for (let i = 0; i < 300; i++) tick()
    assert.equal(S.speed, 0)
    assert.ok(Math.abs(S.cicX) < .5 && S.cicY > hangLength * .85)
    S.angle = Math.PI / 2
    assert.ok(Math.abs(flightPosition(S).fy - cy - orbitY) < 1e-8)
  }
})

test('classic spin gain and decay carry through a reversal, release and pinch', () => {
  const S = createGameState('practice')
  beginSpinPointer(S, 1, point(90, 0))
  let speed = 0
  for (let i = 1; i <= 210; i++) {
    if (i <= 120) {
      const a = Math.min(i, 120 - i) * Math.PI / 30
      moveSpinPointer(S, 1, point(90 * Math.cos(a), 90 * Math.sin(a)), i)
      speed += .09 * Math.PI / 30
    } else if (i === 121) endSpinPointer(S, 1)
    S.pinched = i > 165
    consumeSpin(S, i)
    const angle = S.angle
    stepPhysics(S, {})
    speed *= S.pinched ? .968 : .975
    assert.ok(Math.abs(S.speed - speed) < 1e-9)
    assert.ok(Math.abs(S.angle - angle - speed) < 1e-9)
  }
})

test('a gust drives the visible orbit as well as the gauge', () => {
  const S = createGameState('practice')
  S.event = { type: 'gust', active: true, force: .36 }
  beginSpinPointer(S, 1, point(0, 80))
  let travel = 0, target = 0
  for (let i = 1; i <= 180; i++) {
    const a = Math.PI / 2 - i * Math.PI / 45
    moveSpinPointer(S, 1, point(110 * Math.cos(a), 80 * Math.sin(a)), i)
    consumeSpin(S, i)
    stepPhysics(S, {})
    stepSwing(S)
    if (i > 90) {
      travel += S.swing.rate
      target += S.speed
    }
  }
  assert.ok(S.speed > .34)
  assert.ok(Math.abs(travel - target) < .5)
})

test('a slow small circle starts from the hanging position even after a previous spin', () => {
  for (const direction of [-1, 1]) {
    const S = createGameState('practice')
    updateLayout(S, 390, 844)
    const tick = () => {
      consumeSpin(S, S.tick++)
      stepPhysics(S, {})
      stepSwing(S)
    }
    for (let i = 0; i < 240; i++) tick()
    S.angle = -Math.PI / 2
    const origin = S.swing.angle
    beginSpinPointer(S, 1, point(0, 24))
    let travel = 0
    for (let i = 1; i <= 360; i++) {
      const a = Math.PI / 2 + direction * i * Math.PI / 180
      moveSpinPointer(S, 1, point(24 * Math.cos(a), 24 * Math.sin(a)), S.tick)
      tick()
      if (i === 1) assert.ok(Math.abs(S.angle - origin - S.speed) < 1e-8)
      travel += S.swing.rate
    }
    assert.ok(travel > 2 * Math.PI)
    for (let i = 0; i < 320; i++) tick()
    assert.equal(S.speed, 0)
    assert.ok(Math.abs(S.swing.angle - origin) < .01)
  }
})
