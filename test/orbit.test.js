import { test } from 'node:test'
import assert from 'node:assert/strict'
import { beginSpinPointer, consumeSpin, endSpinPointer, moveSpinPointer } from '../src/game/clock.js'
import { flightPosition } from '../src/game/draw/toy.js'
import { orbitAxes } from '../src/game/orbit.js'
import { stepPhysics } from '../src/game/physics.js'
import { rodPose } from '../src/game/rod.js'
import { createGameState, resetRound, updateLayout } from '../src/game/state.js'
import { stepSwing } from '../src/game/swing.js'

function point(x, y) {
  return { angle: Math.atan2(y, x), distance: Math.hypot(x, y) }
}

test('a continuous drag changes both the shape and the winding of the actual swing', () => {
  for (const [w, h, reduced] of [[390, 844, false], [844, 390, false], [1280, 720, false], [390, 844, true]]) {
    const S = createGameState('practice')
    const { cy, hangLength } = updateLayout(S, w, h)
    S.reducedMotion = reduced
    const tick = () => {
      consumeSpin(S, S.tick++)
      stepPhysics(S, {})
      stepSwing(S)
    }
    beginSpinPointer(S, 1, point(135, 0))
    for (const [rx, ry, direction] of [[135, 60, 1], [60, 135, 1], [60, 135, -1], [135, 60, -1], [60, 135, 1]]) {
      let width = 0, height = 0, winding = 0, lastAngle
      for (let i = 1; i <= 180; i++) {
        const a = direction * i * Math.PI / 45
        moveSpinPointer(S, 1, point(rx * Math.cos(a), ry * Math.sin(a)), S.tick)
        tick()
        if (i <= 120) continue
        const { dx, dy } = rodPose(S)
        const x = S.cicX - dx, y = S.cicY - dy
        width = Math.max(width, Math.abs(x))
        height = Math.max(height, Math.abs(y))
        const angle = Math.atan2(y, x)
        const delta = angle - (lastAngle ?? angle)
        winding += Math.atan2(Math.sin(delta), Math.cos(delta))
        lastAngle = angle
        assert.ok(cy + S.cicY < S.layout.h - 215)
      }
      assert.equal(S.direction, direction)
      assert.ok(winding * direction > 2 * Math.PI)
      assert.equal(height > width, ry > rx)
      const { orbitX, orbitY } = orbitAxes(S)
      assert.equal(orbitY > orbitX, ry > rx)
    }
    endSpinPointer(S, 1)
    for (let i = 0; i < 360; i++) tick()
    assert.ok(Math.abs(S.cicX) < .5 && S.cicY > hangLength * .85)
    const { orbitY } = orbitAxes(S)
    S.angle = Math.PI / 2
    assert.ok(Math.abs(flightPosition(S).fy - cy - orbitY) < 1e-8)
    resetRound(S, 'practice')
    assert.deepEqual(orbitAxes(S).orbitX, S.layout.orbitX)
  }
})

test('a round gesture off centre keeps the previous axis even with batched input', () => {
  for (const vertical of [true, false]) {
    const S = createGameState()
    S.vertical = vertical
    beginSpinPointer(S, 1, point(108, -18))
    for (let i = 1; i <= 240; i++) {
      const a = i * Math.PI / 40
      moveSpinPointer(S, 1, point(18 + 90 * Math.cos(a), -18 + 90 * Math.sin(a)), i)
      if (i % 4 === 0) consumeSpin(S, i)
      assert.equal(S.vertical, vertical)
    }
  }
})

test('reversal requires a continuous arc, never joined across the pivot or separate touches', () => {
  const S = createGameState()
  S.speed = .2
  const at = angle => point(80 * Math.cos(angle), 80 * Math.sin(angle))
  beginSpinPointer(S, 1, at(0))
  moveSpinPointer(S, 1, at(-.6), 1)
  moveSpinPointer(S, 1, point(0, 0), 2)
  moveSpinPointer(S, 1, at(0), 3)
  moveSpinPointer(S, 1, at(-.6), 4)
  endSpinPointer(S, 1)
  beginSpinPointer(S, 2, at(0))
  moveSpinPointer(S, 2, at(-.6), 5)
  consumeSpin(S, 5)
  assert.equal(S.direction, 1)
  moveSpinPointer(S, 2, at(-1), 6)
  consumeSpin(S, 6)
  assert.equal(S.direction, -1)
})
