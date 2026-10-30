import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setMuted } from '../src/audio/context.js'
import { beginSpinPointer, moveSpinPointer, STEP_MS } from '../src/game/clock.js'
import { guidePhase } from '../src/game/draw/effects.js'
import { createEventHelpers } from '../src/game/events.js'
import { practiceHud } from '../src/game/modes/practice.js'
import { stepGame } from '../src/game/simulation.js'
import { createGameState, tryFly, updateLayout } from '../src/game/state.js'

setMuted(true)

// Feed the actual screen-space arrow position back as pointer input.
function arrowPoint(S) {
  const a = guidePhase(S)
  const x = S.layout.orbitX * Math.cos(a)
  const y = S.layout.orbitY * Math.sin(a)
  return { angle: Math.atan2(y, x), distance: Math.hypot(x, y) }
}

test('following the practice arrows reaches green, orange, pinch and full charge', () => {
  for (const [w, h] of [[390, 844], [844, 390], [1280, 720]]) {
    for (const direction of [-1, 1]) {
      const S = createGameState('practice')
      const helpers = createEventHelpers(S)
      updateLayout(S, w, h)
      const start = arrowPoint(S)
      start.angle -= direction * .06
      beginSpinPointer(S, 1, start)
      const origin = S.angle
      for (let i = 1; i <= 590 && S.flyCharge < 100; i++) {
        const now = i * STEP_MS
        S.pinched = S.practice.step === 3
        if (!S.pinched) moveSpinPointer(S, 1, arrowPoint(S), now)
        stepGame(S, helpers, now, true)
        assert.equal(S.direction, direction)
        assert.equal(S.brokenN, 0)
      }
      assert.equal(S.practice.step, 4)
      assert.equal(S.flyCharge, 100)
      assert.equal(Math.sign(S.angle - origin), direction)
      assert.ok(tryFly(S, helpers))
      assert.equal(practiceHud(S).launched, true)
      assert.equal(practiceHud(S).progress, 1)
      assert.equal(S.score, 0)
    }
  }
})
