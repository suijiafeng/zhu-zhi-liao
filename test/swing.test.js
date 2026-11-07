import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState, resetRound, updateLayout } from '../src/game/state.js'
import { stepScene } from '../src/game/draw/scene.js'
import { HANDLE_TIE, ropePoints, toyPose } from '../src/game/draw/rope.js'
import { rodPose } from '../src/game/rod.js'
import { REST_ROTATION } from '../src/game/balance.js'
import { stepPhysics } from '../src/game/physics.js'
import { flightPosition } from '../src/game/draw/toy.js'
import { FLIGHT_TICKS } from '../src/game/constants.js'
import { beginSpinPointer, consumeSpin, endSpinPointer, moveSpinPointer } from '../src/game/clock.js'

function advance(S, n) {
  // 单独检查绳摆时保持转速不变，照常推进轨道角度。
  for (let i = 0; i < n; i++) {
    S.angle += S.speed * S.direction
    stepScene(S)
  }
}

test('the body swings about the knot and gravity brings its mass directly beneath it', () => {
  for (const [w, h] of [[390, 844], [1280, 720]]) {
    const S = createGameState('leisure')
    updateLayout(S, w, h)
    advance(S, 360)
    const rest = toyPose(S)
    assert.ok(rest.center.y > rest.tie.y + 10)
    assert.ok(Math.abs(rest.center.x - rest.tie.x) < .1)
    for (const side of [-1, 1]) {
      const { tie } = toyPose(S)
      S.swing.bodyAngle = REST_ROTATION + side * .55
      S.swing.bodyRate = 0
      const displaced = toyPose(S)
      assert.deepEqual(displaced.tie, tie)
      assert.ok(side * (displaced.center.x - tie.x) < -4)
      advance(S, 1)
      assert.ok(side * S.swing.bodyRate < 0)
      advance(S, 180)
      assert.ok(Math.abs(S.swing.bodyAngle - REST_ROTATION) < .002)
    }
  }
})

test('a slack falling cord applies no torque and a snap frees the center of mass', () => {
  const S = createGameState()
  S.cicX = 0
  S.cicY = -.65 * S.layout.hangLength
  advance(S, 1)
  S.swing.bodyAngle = .38
  advance(S, 6)
  assert.equal(S.swing.pull, 0)
  assert.equal(S.swing.bodyAngle, .38)
  S.speed = .31
  advance(S, 45)
  const release = toyPose(S)
  S.flight = FLIGHT_TICKS
  const launch = toyPose(S, flightPosition(S))
  assert.ok(Math.hypot(launch.x - release.x, launch.y - release.y) < 1e-8)
  assert.equal(launch.rotation, release.rotation)
  S.flight = 0
  S.broken = 69
  advance(S, 1)
  const falling = toyPose(S)
  S.swing.loose.rotation += 1
  const rotated = toyPose(S)
  assert.ok(Math.hypot(falling.center.x - rotated.center.x, falling.center.y - rotated.center.y) < 1e-8)
  assert.notDeepEqual(rotated.tie, falling.tie)
})

test('the hand leads the eyelet around both axes and the cicada settles below the held tip', () => {
  for (const [w, h, direction] of [[390, 844, 1], [1280, 720, -1]]) {
    const S = createGameState('leisure')
    S.mod = {}
    const { orbitX, orbitY, hangLength } = updateLayout(S, w, h)
    const point = angle => {
      const x = orbitX * Math.cos(angle), y = orbitY * Math.sin(angle)
      return { angle: Math.atan2(y, x), distance: Math.hypot(x, y) }
    }
    advance(S, 300)
    const tick = i => {
      consumeSpin(S, i)
      stepPhysics(S, {})
      stepScene(S)
    }
    beginSpinPointer(S, 1, point(0))
    tick(0)
    assert.ok(rodPose(S).dx > 10)
    assert.ok(Math.abs(S.cicX) < 2)
    let winding = 0
    for (let i = 1; i <= 180; i++) {
      const angle = direction * i * Math.PI / 45
      moveSpinPointer(S, 1, point(angle), i)
      tick(i)
      const { dx, dy, eye } = rodPose(S)
      const [start] = ropePoints(S)
      assert.deepEqual([start.x, start.y], [eye.x, eye.y])
      assert.ok(dx * Math.cos(angle) + dy * Math.sin(angle) > 10)
      if (i > 90) winding += S.swing.rate
    }
    assert.ok(winding > Math.PI * 2)
    for (let i = 181; i <= 540; i++) tick(i)
    const { eye } = rodPose(S)
    const { tie } = toyPose(S)
    assert.ok(eye.x > 30)
    assert.ok(Math.abs(tie.x - eye.x) < .5)
    assert.ok(tie.y > eye.y + .65 * hangLength && tie.y < S.cicY)
    endSpinPointer(S, 1)
    for (let i = 541; i <= 900; i++) tick(i)
    assert.ok(Math.abs(rodPose(S).dx) < .1)
    assert.ok(Math.abs(S.cicX) < .5 && S.cicY > orbitY)
  }
})

test('pinching shortens the line, release overshoots and settles, gravity leaves the stopped toy hanging', () => {
  const S = createGameState()
  S.speed = .24
  advance(S, 40)
  const free = S.swing.radius
  const rate = S.swing.rate
  S.pinched = true
  advance(S, 4)
  assert.ok(S.swing.rate > rate)
  advance(S, 28)
  assert.ok(S.swing.radius < free - .18)
  S.pinched = false
  let peak = 0
  for (let i = 0; i < 16; i++) {
    advance(S, 1)
    peak = Math.max(peak, S.swing.radius)
  }
  assert.ok(peak > free)
  advance(S, 54)
  assert.ok(Math.abs(S.swing.radius - free) < .01)
  assert.equal(S.speed, .24)
  S.speed = 0
  advance(S, 1)
  assert.ok(S.swing.rate > 0)
  advance(S, 360)
  assert.ok(Math.abs(S.cicX / S.layout.orbitX) < .01)
  assert.ok(S.cicY > .9 * S.layout.orbitY)
  assert.ok(Math.abs(S.swing.rate) < .001)
  assert.equal(S.score, 0)
})

test('slack line exerts no pull, and centrifugal load straightens the strand at speed', () => {
  const S = createGameState()
  S.cicX = 0
  S.cicY = -.8 * S.layout.hangLength
  advance(S, 10)
  assert.ok(S.swing.radius < S.swing.lineLength)
  assert.equal(S.swing.pull, 0)
  assert.ok(S.swing.vy > 0)
  advance(S, 10)
  assert.ok(S.cicY > 0)
  assert.equal(S.swing.pull, 0)
  let peakPull = 0
  for (let i = 0; i < 20; i++) {
    advance(S, 1)
    peakPull = Math.max(peakPull, S.swing.pull)
  }
  assert.ok(peakPull > 0)
  S.speed = .14
  advance(S, 60)
  const { radius, pull } = S.swing
  const sag = S.rope.sag
  S.speed = .36
  advance(S, 60)
  assert.ok(S.swing.radius > radius)
  assert.ok(S.swing.pull > pull)
  assert.ok(S.rope.sag < sag)
  assert.equal(S.tension, 0)
})

test('a slow hand motion draws the hanging toy to either side, releasing removes the drive', () => {
  for (const side of [-1, 1]) {
    const S = createGameState('leisure')
    advance(S, 360)
    const start = side > 0 ? 0 : Math.PI
    beginSpinPointer(S, 1, { angle: start, distance: 85 })
    for (let i = 1; i <= 18; i++) {
      moveSpinPointer(S, 1, { angle: start + i * .018, distance: 85 }, i)
      consumeSpin(S, i)
      stepPhysics(S, {})
      stepScene(S)
    }
    assert.ok(side * S.cicX > 10)
    endSpinPointer(S, 1)
    consumeSpin(S, 19)
    for (let i = 0; i < 240; i++) {
      stepPhysics(S, {})
      stepScene(S)
    }
    assert.ok(Math.abs(S.cicX) < .5)
    assert.ok(S.cicY > S.layout.orbitY)
  }
})

test('residual motion stays below the pivot and real spin decay leaves the toy hanging from the eyelet', () => {
  for (const [w, h] of [[390, 844], [844, 390], [1280, 720], [768, 1024]]) {
    const S = createGameState('leisure')
    const layout = updateLayout(S, w, h)
    S.mod = {}
    S.speed = .015
    for (let i = 0; i < 120; i++) {
      advance(S, 1)
      assert.ok(S.cicY > 0)
    }
    S.speed = .24
    advance(S, 60)
    let left = false, right = false
    for (let i = 0; i < 360; i++) {
      stepPhysics(S, {})
      stepScene(S)
      if (S.speed < .075) {
        left ||= S.cicX < -5
        right ||= S.cicX > 5
      }
      assert.ok(layout.cy + S.cicY + layout.toyWidth * .36 < layout.h - 215)
    }
    assert.ok(left && right)
    assert.ok(S.cicY > layout.orbitY * 1.15)
    assert.ok(ropePoints(S).every(p => Math.abs(p.x - HANDLE_TIE.x) < .5))
    const y = S.cicY
    S.pinched = true
    advance(S, 45)
    assert.ok(S.cicY < y * .82)
    S.pinched = false
    advance(S, 60)
    assert.ok(Math.abs(S.cicY - y) < 1)
    S.reducedMotion = true
    S.angle = -Math.PI / 2
    advance(S, 1)
    assert.ok(Math.abs(S.cicY - y) < 1)
  }
})

test('launch and snap inherit opposite tangents, the free end falls, and retying restores the anchors', () => {
  for (const direction of [-1, 1]) {
    const S = createGameState()
    S.speed = .25
    S.direction = direction
    advance(S, 25)
    const { cx, cy, orbitX, orbitY } = S.layout
    const cross = (x, y) => S.cicX * y / orbitX - S.cicY * x / orbitY
    S.flight = FLIGHT_TICKS - 1
    const f = flightPosition(S)
    assert.ok(direction * cross((f.fx - cx) / orbitX, (f.fy - cy) / orbitY) > 0)
    S.flight = 0
    S.broken = 69
    S.speed = 0
    advance(S, 1)
    assert.ok(direction * cross(S.swing.loose.vx, S.swing.loose.vy) > 0)
    const vy = S.swing.loose.vy
    advance(S, 65)
    assert.ok(S.swing.loose.vy > vy)
    assert.ok(ropePoints(S).at(-1).y > 0)
    S.broken = 0
    advance(S, 1)
    assert.equal(S.swing.loose, null)
    const tip = ropePoints(S).at(-1)
    assert.deepEqual([tip.x, tip.y], [toyPose(S).tie.x, toyPose(S).tie.y])
  }
})

test('the caught line stays attached through rotation, and reduced motion and restart clear residual swing', () => {
  const S = createGameState()
  S.speed = .27
  advance(S, 10)
  S.flight = S.caughtAt = 34
  S.speed = 0
  for (const [w, h] of [[390, 844], [844, 390], [1280, 720]]) {
    updateLayout(S, w, h)
    advance(S, 1)
    const pose = toyPose(S, flightPosition(S))
    const points = ropePoints(S, pose)
    assert.ok(points.every(p => Number.isFinite(p.length)))
    const end = points.at(-1)
    assert.deepEqual([end.x, end.y], [pose.tie.x, pose.tie.y])
    S.flight--
  }
  S.reducedMotion = true
  advance(S, 1)
  assert.equal(S.swing, null)
  resetRound(S, 'classic')
  assert.equal(S.rope, null)
  assert.equal(S.swing, null)
})
