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

test('leisure guide waits for the first singing gesture, fades once, and resets next session', () => {
 const S=createGameState('leisure')
 const run=(speed,n)=>{S.speed=speed;for(let i=0;i<n;i++)stepLeisure(S,()=>{})}
 run(0,120)
 assert.equal(S.leisure.guide,GUIDE_FADE_TICKS)
 run(.03,1);run(0,180);run(.12,1)
 assert.equal(S.leisure.guide,GUIDE_FADE_TICKS)
 run(.121,1)
 assert.equal(S.leisure.guide,GUIDE_FADE_TICKS-1)
 run(0,GUIDE_FADE_TICKS)
 assert.equal(S.leisure.guide,0)
 run(.2,120);run(0,120)
 assert.equal(S.leisure.guide,0)
 resetRound(S,'leisure')
 assert.equal(S.leisure.guide,GUIDE_FADE_TICKS)
 S.leisure.reducedMotion=true
 run(.03,1);run(0,180)
 assert.equal(S.leisure.guide,GUIDE_FADE_TICKS)
 run(.121,1)
 assert.equal(S.leisure.guide,0)
})


test('leisure listens at every singing speed and keeps only finite credit across short rests',()=>{
 const S=createGameState('leisure')
 let replies=0
 const run=(speed,n,pinched=false)=>{S.speed=speed;S.pinched=pinched;for(let i=0;i<n;i++)stepLeisure(S,()=>replies++)}
 run(0,600);run(.12,600);assert.equal(S.leisure.steady,0);assert.equal(replies,0)
 run(.19,30);run(0,20);assert.equal(S.leisure.steady,25)
 run(.38,35);run(.07,20);assert.equal(S.leisure.steady,55);assert.equal(replies,0)
 run(.22,34);assert.equal(S.leisure.armed,false);assert.equal(S.leisure.steady,89)
 run(.38,1);assert.equal(S.leisure.armed,true);assert.equal(S.leisure.steady,90)
 run(.39,600);run(.075,60);assert.equal(replies,0);assert.equal(S.leisure.steady,90)
 run(.074,1);assert.equal(replies,1);assert.equal(S.leisure.steady,0);assert.equal(S.leisure.cooldown,480)
 run(.39,479);assert.equal(replies,1);assert.equal(S.leisure.steady,0)
 run(.39,1);assert.equal(S.leisure.steady,1);assert.equal(S.leisure.cooldown,0)
 run(.39,89);run(.39,1,true);assert.equal(replies,2)
 run(0,480);run(.24,60);run(0,240);assert.equal(S.leisure.steady,0);assert.equal(replies,2)
 run(.24,40);run(.24,100,true);assert.equal(S.leisure.steady,15);assert.equal(S.leisure.armed,false)
 pauseLeisure(S);assert.equal(S.leisure.steady,0);run(0,60);assert.equal(replies,2)
})


test('muting does not hide the gesture guide, but a successful muted spin does', () => {
 const S=createGameState('leisure')
 setMuted(true)
 S.speed=.2
 for(const key of ['pinched','broken','flight']){
   const saved=S[key]; S[key]=1
   stepLeisure(S,()=>{})
   assert.equal(S.leisure.guide,GUIDE_FADE_TICKS)
   assert.equal(S.leisure.steady,0)
   S[key]=saved
 }
 stepLeisure(S,()=>{})
 assert.equal(S.leisure.guide,GUIDE_FADE_TICKS-1)
 assert.equal(S.leisure.steady,1)
})
