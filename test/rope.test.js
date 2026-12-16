import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState, resetRound, updateLayout } from '../src/game/state.js'
import { beginSpinPointer, endSpinPointer } from '../src/game/clock.js'
import { stepRope, ropePoints, ropeBead, toyPose } from '../src/game/draw/rope.js'
import { rodPose } from '../src/game/rod.js'
import { FLIGHT_TICKS } from '../src/game/constants.js'
import { flightPosition } from '../src/game/draw/toy.js'
import { stepScene } from '../src/game/draw/scene.js'
import { drawBamboo } from '../src/game/draw/bamboo.js'

// 跟踪实际绘制的握柄和铜环，避免只验证两个相同的计算结果。
function renderedRod(S) {
  let x = 0, y = 0, angle = 0, grip, eye
  const stack = []
  const point = (u, v) => [
    x + u * Math.cos(angle) - v * Math.sin(angle),
    y + u * Math.sin(angle) + v * Math.cos(angle),
  ]
  const ctx = new Proxy({
    save() { stack.push([x, y, angle]) },
    restore() { [x, y, angle] = stack.pop() },
    translate(u, v) { [x, y] = point(u, v) },
    rotate(a) { angle += a },
    createLinearGradient() { return { addColorStop() {} } },
    roundRect(u, v, w, h) { if (h === 23) grip = point(u + w / 2, v + h - 1) },
    arc(u, v, r) { if (r === 6) eye = point(u, v) },
  }, { get: (obj, key) => obj[key] ?? (() => {}) })
  drawBamboo(ctx, S)
  return { grip, eye }
}

test('a taut string tugs the grip and stays on the eyelet until both settle', () => {
  for (const [w, h] of [[390, 844], [1280, 720]]) {
    const S = createGameState()
    updateLayout(S, w, h)
    const rest = renderedRod(S)
    let left = false, right = false
    S.speed = .24
    for (let i = 0; i < 90; i++) {
      S.angle += S.speed
      stepScene(S)
      const { grip, eye } = renderedRod(S)
      const start = ropePoints(S)[0]
      assert.ok(Math.hypot(eye[0] - start.x, eye[1] - start.y) < 1e-8)
      left ||= eye[0] < rest.eye[0] - 6 && grip[0] < rest.grip[0] - 1
      right ||= eye[0] > rest.eye[0] + 6 && grip[0] > rest.grip[0] + 1
    }
    assert.ok(left && right)
    S.speed = 0
    for (let i = 0; i < 300; i++) stepScene(S)
    const settled = renderedRod(S)
    assert.ok(Math.abs(settled.eye[0] - rest.eye[0]) < .1)
    assert.ok(Math.hypot(settled.grip[0] - rest.grip[0], settled.grip[1] - rest.grip[1]) < .1)
  }
})

test('the palm follows a stroke on both axes and eases back unless motion is reduced', () => {
  for (const [w, h] of [[390, 844], [1280, 720]]) {
    for (const reduced of [false, true]) {
      const S = createGameState()
      updateLayout(S, w, h)
      S.reducedMotion = reduced
      const rest = renderedRod(S)
      const stroke = () => {
        stepScene(S)
        const { grip, eye } = renderedRod(S)
        const [start] = ropePoints(S)
        assert.ok(Math.hypot(eye[0] - start.x, eye[1] - start.y) < 1e-8)
        return Math.hypot(grip[0] - rest.grip[0], grip[1] - rest.grip[1])
      }
      beginSpinPointer(S, 1, { angle: -Math.PI * .75, distance: 160 })
      const first = stroke()
      for (let i = 0; i < 30; i++) stroke()
      const { grip, eye } = renderedRod(S)
      for (const axis of [0, 1]) {
        const travel = rest.grip[axis] - grip[axis]
        assert.ok(travel > 5 && travel < rest.eye[axis] - eye[axis])
      }
      const held = stroke()
      assert.ok(reduced ? Math.abs(first - held) < 1e-8 : first > 0 && first < held)
      endSpinPointer(S, 1)
      const release = stroke()
      assert.ok(reduced ? release < 1e-8 : release > held * .5)
      for (let i = 0; i < 240; i++) stroke()
      assert.ok(stroke() < .1)
    }
  }
})

test('string anchors and arc length beads stay on the strand at every angle', () => {
  const S = createGameState()
  for (let i = 0; i < 360; i++) {
    S.angle = i / 20; S.speed = .24; stepScene(S)
    const points = ropePoints(S)
    const { eye } = rodPose(S)
    assert.equal(points[0].x, eye.x)
    assert.equal(points[0].y, eye.y)
    const tie = toyPose(S).tie
    assert.ok(Math.hypot(points.at(-1).x-tie.x, points.at(-1).y-tie.y)<1e-10)
    for (const fraction of [.31,.46]) {
      const p = ropeBead(points,fraction)
      const len = points.at(-1).length*fraction
      const idx = points.findIndex(v=>v.length>=len)
      const a = points[idx-1], b=points[idx]
      assert.ok(Math.abs((p.x-a.x)*(b.y-a.y)-(p.y-a.y)*(b.x-a.x)) < 1e-8)
    }
  }
})
test('low speed sag, high speed tension, continuous damped easing on release', () => {
  const S=createGameState()
  const tick=(speed,n)=>{S.speed=speed;for(let i=0;i<n;i++)stepRope(S)}
  tick(0,60);const low=S.rope.sag
  tick(.34,60);const high=S.rope.sag
  assert.ok(low>30 && high<5)
  tick(0,1);assert.ok(S.rope.sag>high&&S.rope.sag<low-20)
  tick(0,70);assert.ok(Math.abs(S.rope.sag-low)<.01)
  S.flight=1;stepRope(S);assert.equal(S.rope,null)
  S.flight=0;stepRope(S);assert.ok(S.rope)
  resetRound(S,'classic');assert.equal(S.rope,null)
  stepRope(S);updateLayout(S,390,844);assert.equal(S.rope,null)
})

test('rotation keeps the projected orbit and flight inside both phone orientations', () => {
  const S = createGameState()
  S.speed = .22
  S.angle = .92
  stepScene(S)
  const x = S.cicX / S.layout.orbitX
  const y = S.cicY / S.layout.orbitY
  for (const [width, height] of [[390, 844], [844, 390], [320, 568], [1440, 810], [768, 1024]]) {
    const { cx, cy, orbitX, orbitY, toyWidth, w, h } = updateLayout(S, width, height)
    assert.ok(Math.abs(S.cicX / orbitX - x) < 1e-9)
    assert.ok(Math.abs(S.cicY / orbitY - y) < 1e-9)
    assert.ok(orbitX + toyWidth * .57 < cx)
    assert.ok(cy + orbitY + toyWidth * .42 < h - 215)
    S.flight = FLIGHT_TICKS
    const start = flightPosition(S)
    assert.equal(start.fx, cx + S.cicX)
    assert.equal(start.fy, cy + S.cicY)
    for (; S.flight > 0; S.flight--) {
      const { fx, fy } = flightPosition(S)
      assert.ok(fx >= 0 && fx <= w && fy >= 0 && fy <= h - 215)
    }
    const end = flightPosition(S)
    assert.ok(Math.abs(end.fx - cx - Math.cos(S.angle) * orbitX) < 1e-9)
    assert.ok(Math.abs(end.fy - cy - Math.sin(S.angle) * orbitY) < 1e-9)
  }
})
