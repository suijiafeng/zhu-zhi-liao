import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState, tryFly } from '../src/game/state.js'
import { stepPractice, practiceHud } from '../src/game/modes/practice.js'
import { stepGame } from '../src/game/simulation.js'
import { createEventHelpers } from '../src/game/events.js'
import { setMuted } from '../src/audio/context.js'
setMuted(true)
test('five practice goals require actual motion and release, without score or clock progression',()=>{
 const S=createGameState('practice'), helpers=createEventHelpers(S)
 const run=(speed,n,pinched=false)=>{S.speed=speed;S.pinched=pinched;let done=false;for(let i=0;i<n;i++)done=stepPractice(S,helpers);return done}
 run(0,120);assert.equal(S.practice.step,0)
 run(.04,12);assert.equal(S.practice.step,1)
 run(.21,119);assert.equal(S.practice.step,1)
 run(.21,1);assert.equal(S.practice.step,2);assert.ok(S.crowd>30)
 run(.24,30);assert.equal(S.practice.step,2)
 run(.34,1);assert.equal(S.practice.faster,true)
 run(.22,18);assert.equal(S.practice.step,3)
 run(.1,15,true);assert.equal(S.practice.step,3)
 run(.1,1,true);assert.equal(S.practice.step,4)
 run(.22,120);assert.equal(practiceHud(S).fly,true)
 assert.ok(tryFly(S,helpers));assert.equal(S.score,0)
 run(0,1);assert.equal(S.practice.launched,true)
 S.flight=0;assert.equal(run(0,1),true)
 assert.equal(S.score,0);assert.equal(S.timeLeft,3600)
})
test('practice does not enter regular scoring, events or result persistence',()=>{
 const S=createGameState('practice'), helpers=createEventHelpers(S)
 for(let n=0;n<7200;n++)assert.equal(stepGame(S,helpers,n*1000/60,true).over,false)
 assert.equal(S.timeLeft,3600);assert.equal(S.score,0);assert.equal(S.event,null)
})


test('pinch guidance reflects contiguous valid simulation ticks, not elapsed pressing time',()=>{
 const S=createGameState('practice'), helpers=createEventHelpers(S)
 S.practice.step=3
 const run=(speed,held,n)=>{S.speed=speed;S.pinched=held;for(let i=0;i<n;i++)stepPractice(S,helpers);return practiceHud(S)}
 let hud=run(.035,true,30);assert.equal(hud.step,3);assert.equal(hud.pinchReady,false);assert.equal(hud.pinched,true);assert.equal(hud.progress,0)
 hud=run(.12,false,20);assert.equal(hud.pinchReady,true);assert.equal(hud.pinched,false);assert.equal(hud.progress,0)
 hud=run(.12,true,4);assert.equal(hud.progress,4/16)
 hud=run(.12,false,1);assert.equal(hud.progress,0);assert.equal(hud.pinched,false)
 hud=run(.12,true,7);assert.equal(hud.progress,7/16)
 hud=run(.03,true,1);assert.equal(hud.progress,0);assert.equal(hud.pinchReady,false)
 hud=run(.12,true,15);assert.equal(hud.step,3);assert.equal(hud.progress,15/16)
 S.broken=2;hud=run(.12,true,1);assert.equal(hud.progress,0);assert.equal(hud.pinchReady,false)
 S.broken=0;hud=run(.12,true,15);assert.equal(hud.step,3)
 hud=run(.12,true,1);assert.equal(hud.step,4);assert.equal(hud.pinchReady,false);assert.equal(hud.pinched,false)
})
