import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createClock, queueSpin, STEP_MS } from '../src/game/clock.js'
import { createGameState, resetRound, updateLayout, tryFly } from '../src/game/state.js'
import { createEventHelpers } from '../src/game/events.js'
import { breakThreshold, inZone, isScaringCat, zoneBounds } from '../src/game/physics.js'
import { stepGame } from '../src/game/simulation.js'
import { drawFrame } from '../src/game/draw/scene.js'
import { setMuted } from '../src/audio/context.js'
setMuted(true)
function seeded(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}
function run(hz, mode, seconds) {
  const old = Math.random
  // Each frame-rate run represents a separate fresh player/profile.
  const storage = new Map()
  globalThis.localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  }
  Math.random = seeded(4123)
  try {
    const S = createGameState(mode)
    S.mod = { id: 'test', mult: 1, particle: { kind:'rain', rate: 0.8 } }
    S.zone = { lo: .1, hi: .34 }
    S.eventCooldown = 200
    S.speed = .15
    const helpers = createEventHelpers(S)
    const clock = createClock(0)
    let next = 1, end, flyEnd, breakEnd
    for (let frame = 1; frame <= hz * seconds; frame++) {
      const now = frame * 1000 / hz
      while (next * STEP_MS <= now + 1e-7) {
        queueSpin(S, next * .055 % (Math.PI*2), next * STEP_MS)
        next++
      }
      clock.advance(now, timestamp => {
        if (S.tick === 600) { S.flyCharge = 100; assert.equal(tryFly(S, helpers),true) }
        if (S.tick === 800) { S.speed = .9; S.tension = .99; S.shield = false }
        const wasFlight = S.flight, wasBroken = S.broken
        end = stepGame(S, helpers, timestamp, true)
        if (wasFlight && !S.flight) flyEnd = S.tick
        if (wasBroken && S.broken === 1) breakEnd = S.tick
        return !end.over
      })
      if (end?.over) break
    }
    delete S.spinQueue
    return { S, end, flyEnd, breakEnd }
  } finally {
    Math.random = old
    delete globalThis.localStorage
  }
}
test('30/60/120Hz same input, physics, events, scores, flight, snap and particles', () => {
  const mid = run(60, 'classic', 20)
  assert.equal(mid.S.tick, 1200)
  assert.equal(mid.S.timeLeft, 2400)
  assert.equal(mid.flyEnd, 770)
  assert.equal(mid.breakEnd,869)
  assert.ok(mid.S.score > 500)
  assert.ok(mid.S.scenery.length > 0)
  assert.deepEqual(run(30,'classic',20), mid)
  assert.deepEqual(run(120,'classic',20), mid)
  const end = run(60,'classic',60)
  assert.equal(end.S.tick,3600)
  assert.equal(end.end.over,true)
  assert.deepEqual(run(30,'classic',60),end)
  assert.deepEqual(run(120,'classic',60),end)
})
test('bounded catch-up and suspended clock',()=>{
  let n=0;const clock=createClock(0)
  clock.advance(60000,()=>n++)
  assert.equal(n,6)
  clock.reset(120000)
  clock.advance(120000+STEP_MS,()=>n++)
  assert.equal(n,7)
})
test('draw is pure and consumes no gameplay RNG',()=>{
  const S=createGameState()
  S.mod={particle:{kind:'rain',rate:1}}
  S.flight=100;S.shake=7
  const original = structuredClone(S)
  const gradient={addColorStop(){}}
  const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(t,k)=>t[k]??(()=>{}),set:()=>true})
  const old=Math.random
  Math.random=()=>{throw Error('draw consumed RNG')}
  try{for(let i=0;i<100;i++)drawFrame(ctx,S);assert.deepEqual(S,original)}finally{Math.random=old}
})
test('desktop and mobile layout preserve aspect ratio and gauge clearance',()=>{
  for(const [w,h] of [[1240,820],[390,844],[2560,1440]]){
    const S=createGameState(); const l=updateLayout(S,w,h)
    assert.ok(Math.abs(l.w/l.h-w/h)<1e-8)
    assert.ok(l.cy+l.radius*.55+26+35 < l.h-118-78-7)
  }
})

test('red speeds cannot score or scare the cat even with a widened green zone', () => {
  const S = createGameState('endless')
  S.survived = 3600
  S.zone = { lo: .26, hi: .35 }
  S.fever = S.rosinBoost = 60
  S.event = { type: 'cat', stage: 'stalk' }
  S.speed = breakThreshold(S)
  assert.equal(zoneBounds(S).hi, S.speed)
  assert.ok(inZone(S) && isScaringCat(S))
  S.speed += .001
  assert.equal(inZone(S), false)
  assert.equal(isScaringCat(S), false)
})

test('an active event waits while the toy is in flight', () => {
  const S = createGameState()
  const helpers = createEventHelpers(S)
  S.event = { type: 'cat', stage: 'stalk', t: 60, scare: 42, fromLeft: true }
  S.flyCharge = 100
  assert.ok(tryFly(S, helpers))
  while (S.flight > 1) stepGame(S, helpers, (S.tick + 1) * STEP_MS, true)
  assert.equal(S.event.t, 60)
  assert.equal(S.event.scare, 42)
  assert.equal(S.brokenN, 0)
  stepGame(S, helpers, (S.tick + 1) * STEP_MS, true)
  assert.equal(S.event.t, 59)
})

test('the preview carries into play and fractional crowd levels still trigger cheers', () => {
  const S = createGameState()
  const preview = { id: 'test', startCrowd: 35.5 }
  assert.equal(resetRound(S, 'classic', preview), preview)
  const helpers = createEventHelpers(S)
  S.pinched = true
  for (let i = 1; i <= 55; i++) stepGame(S, helpers, i * STEP_MS, true)
  assert.ok(S.crowdFaces.some(f => f.wa > 0))
})
