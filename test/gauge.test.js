import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState } from '../src/game/state.js'
import { breakThreshold } from '../src/game/physics.js'
import { drawFrame } from '../src/game/draw/scene.js'
test('endless red warning threshold uses actual physics threshold',()=>{
 const S=createGameState('endless');assert.equal(breakThreshold(S),.42)
 S.survived=60*60;assert.ok(Math.abs(breakThreshold(S)-.36)<1e-10)
 S.mode='classic';assert.equal(breakThreshold(S),.42)
})

test('green zone remains green in fever and warnings distinguish slight overspeed',()=>{
 const S=createGameState();S.zone={lo:.12,hi:.22};S.mod={};S.speed=.19;S.fever=100
 const strokes=[],texts=[]
 const gradient={addColorStop(){}}
 const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,stroke(){strokes.push(ctx.strokeStyle)},fillText(text){texts.push(text)}},{get:(t,k)=>t[k]??(()=>{}),set(t,k,v){t[k]=v;return true}})
 drawFrame(ctx,S)
 assert.ok(strokes.includes('rgba(90,170,90,0.85)'))
 assert.ok(texts.includes('狂欢 ×2 · 保持绿区'))
 S.fever=0;S.speed=.28;drawFrame(ctx,S)
 assert.ok(texts.includes('稍慢一点，回到绿区'))
 S.speed=.44;drawFrame(ctx,S)
 assert.ok(texts.includes('太快了，线要断！'))
})
