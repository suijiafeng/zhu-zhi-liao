import test from 'node:test'
import assert from 'node:assert/strict'
import { allScenes } from '../scripts/scenes.mjs'
import { createWaterside } from '../src/game/draw/waterside.js'

// 优先选一次能覆盖三种新景物的真实组合，再补齐只能单独出现的景物。
function* samples() {
  const choices = new Map()
  for (const scene of allScenes([{ id: 'plain' }])) {
    const ids = [scene.skyEvent, scene.waterside, scene.life].filter(Boolean)
    const key = ids.join('/')
    if (ids.length && !choices.has(key)) choices.set(key, { ids, scene })
  }
  const seen = new Set()
  for (const count of [3, 2, 1]) {
    for (const { ids, scene } of choices.values()) {
      if (ids.filter(id => !seen.has(id)).length !== count) continue
      for (const id of ids) seen.add(id)
      yield scene
    }
  }
}

const radii = { arc: [2], ellipse: [2, 3], arcTo: [4], createRadialGradient: [2, 5] }
const gradient = { addColorStop(n) { assert.ok(n >= 0 && n <= 1, 'invalid gradient stop') } }

function fakeContext(canvas, stacks) {
  const stack = []
  stacks.push(stack)
  return new Proxy({
    canvas, globalAlpha: 1,
    save() { stack.push(this.globalAlpha) },
    restore() {
      if (!stack.length) assert.fail('restore without save')
      this.globalAlpha = stack.pop()
    },
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) } },
  }, {
    get(ctx, key) {
      return ctx[key] ??= (...args) => {
        for (const n of args) {
          if (n === undefined || (typeof n === 'number' && !Number.isFinite(n))) assert.fail(`${key}: ${n}`)
        }
        if (radii[key]?.some(i => args[i] < 0)) assert.fail(`${key}: negative radius`)
        if (key === 'createLinearGradient' || key === 'createRadialGradient') return gradient
      }
    },
    set(ctx, key, value) {
      if (typeof value === 'number' && !Number.isFinite(value)) assert.fail(`${key}: ${value}`)
      ctx[key] = value
      return true
    },
  })
}

test('nature scenes render finite geometry and balance canvas state on phone and desktop', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const stacks = []
  globalThis.document = { createElement: () => ({ getContext() { return fakeContext(this, stacks) } }) }
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original)
    else delete globalThis.document
  })
  const scenes = [...samples()]
  assert.ok(scenes.length)
  for (const [width, height] of [[390, 844], [1280, 800]]) {
    const draw = createWaterside(fakeContext({ width, height }, stacks))
    for (const [i, environment] of scenes.entries()) {
      const { skyEvent, waterside, life } = environment
      const label = `${width}×${height} ${skyEvent}/${waterside}/${life}`
      for (const time of [.95, 3.1]) {
        assert.doesNotThrow(() => draw(i * 13 + time, { mode: 'leisure', environment }), label)
        assert.ok(stacks.every(stack => !stack.length), `${label} unbalanced save`)
      }
    }
    assert.doesNotThrow(() => draw(0, { mode: 'classic', environment: scenes[0] }))
    assert.ok(stacks.every(stack => !stack.length))
  }
})
