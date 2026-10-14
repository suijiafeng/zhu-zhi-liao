import test from 'node:test'
import assert from 'node:assert/strict'
import { createGameState, updateLayout } from '../src/game/state.js'
import { drawFrame } from '../src/game/draw/scene.js'

function fakeContext(canvas) {
  const gradient = { addColorStop() {} }
  return new Proxy({ canvas, createLinearGradient: () => gradient, createRadialGradient: () => gradient }, {
    get: (ctx,key) => ctx[key] ?? (() => {}),
    set: (ctx,key,value) => { ctx[key] = value; return true },
  })
}

test('static market layer reuses one sheet and invalidates with layout, pixel size and palette', (t) => {
  const descriptor=Object.getOwnPropertyDescriptor(globalThis, 'OffscreenCanvas')
  const sheets=[]
  Object.defineProperty(globalThis, 'OffscreenCanvas', { configurable:true, value:class {
    constructor(width,height) { this.width=width; this.height=height; sheets.push(this) }
    getContext() { return fakeContext(this) }
  } })
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'OffscreenCanvas', descriptor)
    else delete globalThis.OffscreenCanvas
  })
  const S=createGameState()
  S.mod={ dark:false }
  updateLayout(S,390,844)
  const canvas={width:780,height:1688}
  const ctx=fakeContext(canvas)
  const blits=[]
  ctx.drawImage=(sheet)=>blits.push(sheet)
  drawFrame(ctx,S)
  assert.equal(sheets.length,1)
  assert.ok(sheets[0].height<canvas.height/2)
  S.tick++
  S.mod={ dark:false, bg:{top:'#abc',bottom:'#def'} }
  drawFrame(ctx,S)
  assert.equal(sheets.length,1)
  assert.equal(blits[0],blits[1])
  S.mod.dark=true
  drawFrame(ctx,S)
  assert.equal(sheets.length,2)
  canvas.width=390;canvas.height=844
  drawFrame(ctx,S)
  assert.equal(sheets.length,3)
  updateLayout(S,844,390)
  canvas.width=1688;canvas.height=780
  drawFrame(ctx,S)
  assert.equal(sheets.length,4)
  drawFrame(ctx,S)
  assert.equal(blits.at(-1),blits.at(-2))
  Object.defineProperty(globalThis, 'OffscreenCanvas', { configurable:true, value:class { constructor() { throw Error('unavailable') } } })
  canvas.width=844;canvas.height=390
  assert.doesNotThrow(()=>drawFrame(ctx,S))
  assert.equal(sheets.length,4)
})
