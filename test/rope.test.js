import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState, resetRound, updateLayout } from '../src/game/state.js'
import { stepRope, ropePoints, ropeBead, toyPose, HANDLE_TIE } from '../src/game/draw/rope.js'
import { stepScene } from '../src/game/draw/scene.js'

test('string anchors and arc length beads stay on the strand at every angle', () => {
  const S = createGameState()
  for (let i = 0; i < 360; i++) {
    S.angle = i / 20; S.speed = .24; stepScene(S)
    const points = ropePoints(S)
    assert.equal(points[0].x, HANDLE_TIE.x)
    assert.equal(points[0].y, HANDLE_TIE.y)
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
