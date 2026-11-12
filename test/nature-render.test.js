import test from 'node:test'
import assert from 'node:assert/strict'
import { allScenes } from '../scripts/scenes.mjs'
import { createWaterside } from '../src/game/draw/waterside.js'
import { dockLayout } from '../src/game/draw/dock.js'
import { natureLayers } from '../src/game/environment/nature.js'
import { createYear } from '../src/game/environment/year.js'
import { depthScale, waterDepth } from '../src/game/draw/perspective.js'
import { traceInsect } from '../src/game/draw/wildlife/insects.js'
import { koi } from '../src/game/draw/wildlife/water.js'

// 优先选一次能覆盖多层的组合，也保留强降水时没有动物和天象的样例。
function* samples() {
  const keys = ['weather', ...natureLayers.map(layer => layer.key).filter(Boolean)]
  const choices = new Map()
  for (const scene of allScenes([{ id: 'plain' }])) {
    const ids = keys.map(key => scene[key]).filter(Boolean)
    const key = ids.join('/')
    if (!choices.has(key)) choices.set(key, { ids, scene })
  }
  const seen = new Set()
  for (let count = keys.length; count > 0; count--) {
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

test('a butterfly approaches the cat from the far bank at the scale of each plane', () => {
  for (const [w, h] of [[850, 1840], [1778, 1000]]) {
    const shore = Math.round(h * .8)
    const dock = dockLayout(w, h, shore)
    const scene = { w, h, shore, dock, life: 'butterfly', motion: { tipX: null } }
    const state = { alarm: 10, approach: 0, dt: 0 }
    assert.equal(waterDepth(scene, shore), 0)
    assert.equal(waterDepth(scene, dock.base), 1)
    traceInsect(scene, 10.5, state)
    const distant = state.scale
    traceInsect(scene, 3.2, state)
    assert.ok(distant > 0 && distant < state.scale / 2)
    assert.ok(52 * state.scale < 28 * depthScale(scene, 1))
    assert.deepEqual(scene.prey, { x: state.x, y: state.y })
  }
})

test('koi clear the dock and lotus leaves throughout the swim and leap', () => {
  for (const [w, h] of [[850, 1840], [1000, 1000], [1778, 1000], [2300, 1000]]) {
    const shore = Math.round(h * (h > w ? .821 : .766))
    const dock = dockLayout(w, h, shore)
    const scene = { w, shore, dock, darkness: 0 }
    const ctx = fakeContext({ width: w, height: h }, [])
    const tail = 47 * Math.max(.92, dock.pondScale)
    for (let tick = 0; tick < 12 * 24; tick++) {
      koi(ctx, scene, tick / 24, { alarm: 10 })
      assert.ok(scene.prey.x - tail > dock.width)
      assert.ok(scene.prey.x + tail < w - 535 * dock.pondScale)
      assert.ok(scene.prey.y > shore && scene.prey.y < h)
    }
  }
})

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
    const ctx = fakeContext({ width, height }, stacks)
    const year = createWaterside(ctx, { year: createYear(0), quiet: false })
    for (const t of [2, 12, 161, 785, 2133, 4202, 5308, 7240, 8761]) {
      year(t)
      assert.ok(stacks.every(stack => !stack.length))
    }
    const draw = createWaterside(ctx)
    for (const time of [11.13, 35.62, 36.91, 42, 46.5, 80, 96.91, 102.75, 109]) {
      draw(time)
      assert.ok(stacks.every(stack => !stack.length))
    }
    for (const [i, environment] of scenes.entries()) {
      const { weather, skyEvent, waterside, life } = environment
      const label = `${width}×${height} ${weather}/${skyEvent}/${waterside}/${life}`
      for (const tick of [120, 186]) {
        assert.doesNotThrow(() => draw(i * 8 + tick / 60, { mode: 'leisure', environment, tick }), label)
        assert.ok(stacks.every(stack => !stack.length), `${label} unbalanced save`)
      }
    }
    assert.doesNotThrow(() => draw(0, { mode: 'classic', environment: scenes[0] }))
    assert.ok(stacks.every(stack => !stack.length))
  }
})
