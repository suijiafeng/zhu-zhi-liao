import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareFisher } from '../src/game/draw/bankAngler.js'
import { basketVisitor, dockCats } from '../src/game/environment/cats.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { createYear } from '../src/game/environment/year.js'

function frame(environment) {
  const scene = { ...environment, w: 1778, h: 1000, shore: 761, quiet: true, titleScreen: true }
  scene.fishing = prepareFisher(scene)
  return scene
}

test('橘猫先从栈桥走远，坐到竹篓边，沿石阶离开后才回到码头', () => {
  const steps = []
  let waited = 0
  for (let t = -9; t <= 46; t += .125) {
    const scene = frame(homeEnvironment(t, 13))
    const cat = scene.fishing?.cat
    const orange = dockCats(scene).find(c => c.key === 'ginger-0')
    if (cat?.alpha) {
      assert.equal(cat.key, 'ginger-0')
      assert.equal(orange, undefined)
      assert.equal(scene.fishing.basket, 1)
      if (!cat.walk) waited += .125
    }
    const step = orange ? orange.arrival ? '回来' : orange.departure ? '出发' : '码头'
      : !cat?.alpha ? '路上' : !cat.walk ? '等鱼' : cat.leaving ? '上阶' : '下阶'
    if (steps.at(-1) !== step) steps.push(step)
  }
  assert.deepEqual(steps, ['码头', '出发', '路上', '下阶', '等鱼', '上阶', '路上', '回来', '码头'])
  assert.ok(waited >= 15)
})

test('先晴后雨的钓期，小猫一直留在码头，不在撑伞时突然消失', () => {
  let dry = false, wet = false
  for (let t = 1; t < 32; t++) {
    const scene = frame(homeEnvironment(t))
    dry ||= scene.rain === 0
    wet ||= scene.rain > .3
    assert.equal(scene.fishingWindow.dry, false)
    assert.equal(scene.fishing.cat, undefined)
    assert.ok(dockCats(scene).some(c => c.key === 'ginger-0'))
  }
  assert.ok(dry && wet)
})

test('逐日观景中白额小猫抬头看鱼，孩子同行、雨天或冬日晒背时不占石阶', () => {
  const scene = frame(createYear(0, 0)(5716))
  const { fishing } = scene
  assert.equal(fishing.cat.key, 'blaze-0')
  assert.ok(fishing.cat.blaze && fishing.cat.alpha === 1 && fishing.catch > .9)
  assert.deepEqual(dockCats(scene).map(c => c.id), ['silver', 'ginger'])
  for (const key of ['child', 'winter']) {
    assert.equal(basketVisitor(scene, { ...fishing, [key]: true }), undefined)
  }
  assert.equal(basketVisitor({ ...scene, fishingWindow: { dry: false } }, fishing), undefined)
})
