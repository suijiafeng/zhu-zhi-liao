import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState } from '../src/game/state.js'
import { sampleTime, beginSpinPointer, moveSpinPointer, endSpinPointer, consumeSpin } from '../src/game/clock.js'
const point = (angle,distance=80)=>({angle,distance})
test('second finger cannot change or release active spin',()=>{
 const S=createGameState()
 assert.equal(beginSpinPointer(S,1,point(0)),true)
 moveSpinPointer(S,1,point(.1),10)
 assert.equal(beginSpinPointer(S,2,point(3)),false)
 moveSpinPointer(S,2,point(-3),11)
 assert.equal(endSpinPointer(S,2),false)
 moveSpinPointer(S,1,point(.2),12)
 consumeSpin(S,12)
 assert.ok(Math.abs(S.speed-.018)<1e-10)
 assert.equal(endSpinPointer(S,1),true)
})
test('center motion and re-entry do not produce angle jump',()=>{
 const S=createGameState()
 beginSpinPointer(S,1,point(0,2))
 for(let i=0;i<32;i++)moveSpinPointer(S,1,point(i*Math.PI/2,2),i)
 moveSpinPointer(S,1,point(2.7),33)
 consumeSpin(S,33)
 assert.equal(S.speed,0)
 moveSpinPointer(S,1,point(2.8),34)
 consumeSpin(S,34)
 assert.ok(Math.abs(S.speed-.009)<1e-10)
 S.flight=1
 moveSpinPointer(S,1,point(-2),35)
 S.flight=0
 moveSpinPointer(S,1,point(1.7),36)
 consumeSpin(S,36)
 assert.ok(Math.abs(S.speed-.009)<1e-10)
})

test('straight swipes across the pivot cannot masquerade as half a turn between samples', () => {
  for (const direction of [-1, 1]) {
    const S = createGameState()
    beginSpinPointer(S, 9, point(0, 60))
    // Slightly off-centre, not an exact diameter. Neither sample is inside.
    moveSpinPointer(S, 9, point(direction * 3.04, 34), 10)
    consumeSpin(S, 10)
    assert.equal(S.speed, 0)
    moveSpinPointer(S, 9, point(direction * 3.14, 34), 20)
    consumeSpin(S, 20)
    assert.ok(Math.abs(S.speed - .009) < 1e-10)
  }
})

test('sparse arcs clear of the pivot and small circles at its rim keep their gain', () => {
  for (const [radius, delta, steps] of [[80, 2.5, 1], [16, Math.PI / 9, 18]]) {
    const S = createGameState()
    beginSpinPointer(S, 1, point(0, radius))
    for (let i = 1; i <= steps; i++) {
      const a = i * delta
      moveSpinPointer(S, 1, point(Math.atan2(Math.sin(a), Math.cos(a)), radius), i)
    }
    consumeSpin(S, steps)
    assert.ok(Math.abs(S.speed - steps * delta * .09) < 1e-10)
  }
})

test('native events on another time base arrive on the next tick with coalesced spacing intact', () => {
  const S = createGameState()
  const latest = 819569865783
  const now = 6895
  beginSpinPointer(S, 1, point(0))
  moveSpinPointer(S, 1, point(.12), sampleTime(latest - 8, latest, now))
  moveSpinPointer(S, 1, point(.22), sampleTime(latest, latest, now))
  consumeSpin(S, now - 4)
  assert.ok(Math.abs(S.speed - .12 * .09) < 1e-10)
  consumeSpin(S, now + 16)
  assert.ok(Math.abs(S.speed - .22 * .09) < 1e-10)
  assert.equal(S.spinQueue.length, 0)
  assert.equal(sampleTime(6860, 6868, now), 6860)
  assert.equal(sampleTime(NaN, latest, now), now)
})
