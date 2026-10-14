import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState, resetRound } from '../src/game/state.js'
import { stepGame } from '../src/game/simulation.js'
import { stepLeisure, pauseLeisure, GUIDE_FADE_TICKS } from '../src/game/modes/leisure.js'
import { createEventHelpers } from '../src/game/events.js'
import { setMuted } from '../src/audio/context.js'

test('leisure has no timer, score, events, or termination after 2 minutes',()=>{
 setMuted(true)
 const S=createGameState('leisure')
 const helpers=createEventHelpers(S)
 const initialTime=S.timeLeft
 for(let i=0;i<7200;i++){
   if(i%5===0)S.speed=3 // deliberately vigorous motion; the relaxed mode protects the toy
   assert.equal(stepGame(S,helpers,i*1000/60,true).over,false)
 }
 assert.equal(S.timeLeft,initialTime)
 assert.equal(S.score,0)
 assert.equal(S.combo,0)
 assert.equal(S.event,null)
 assert.equal(S.broken,0)
 assert.equal(S.brokenN,0)
 assert.ok(S.speed<.4)
})
test('response requires sustained play followed by a real pause, and cannot spam',()=>{
 const S=createGameState('leisure')
 let replies=0
 const run=(speed,n,pinched=false)=>{S.speed=speed;S.pinched=pinched;for(let i=0;i<n;i++)stepLeisure(S,()=>replies++)}
 run(.2,89);run(0,1);assert.equal(replies,0)
 run(.2,90);run(.2,100);assert.equal(replies,0)
 run(.2,1,true);assert.equal(replies,1)
 assert.ok(S.leisure.echo>0)
 run(.2,300);run(0,1);assert.equal(replies,1)
 run(0,200);run(.2,90);run(0,1);assert.equal(replies,2)
 let stopped=0;S.echoStop=()=>stopped++;pauseLeisure(S)
 assert.equal(stopped,1);assert.equal(S.leisure.echo,0);assert.equal(S.leisure.armed,false)
})

test('leisure guide waits for the first effective movement, fades once, and resets next session', () => {
 const S=createGameState('leisure')
 const run=(speed,n)=>{S.speed=speed;for(let i=0;i<n;i++)stepLeisure(S,()=>{})}
 run(0,120)
 assert.equal(S.leisure.guide,GUIDE_FADE_TICKS)
 run(.03,1)
 assert.equal(S.leisure.guide,GUIDE_FADE_TICKS-1)
 run(0,GUIDE_FADE_TICKS)
 assert.equal(S.leisure.guide,0)
 run(.2,120);run(0,120)
 assert.equal(S.leisure.guide,0)
 resetRound(S,'leisure')
 assert.equal(S.leisure.guide,GUIDE_FADE_TICKS)
 S.leisure.reducedMotion=true
 run(.03,1)
 assert.equal(S.leisure.guide,0)
})
