import test from 'node:test'
import assert from 'node:assert/strict'
import { homeEnvironment } from '../src/game/environment/home.js'
import { createYear } from '../src/game/environment/year.js'
import { pondWater } from '../src/game/environment/pond.js'
import { egretVisit } from '../src/game/environment/riverLife.js'

const low = s => pondWater({ ...s, titleScreen: true }).drop

test('快览退水后才来，等麻雀睡熟、秋鸭入桥，不打断小龟入水或秋渡', () => {
  for (const [seed, middle, other] of [[1, 96.25, 'turtle'], [13, 165.46875, 'geese']]) {
    const at = t => homeEnvironment(t, seed)
    assert.ok(Math.abs(at(middle).shallowEgret - .5) < 1e-8)
    for (let t = middle - 6; t <= middle + 6; t += .125) {
      const s = at(t)
      if (s.shallowEgret == null) continue
      assert.ok(low(s) > .7)
      assert.equal(s.life, other)
      assert.equal(s.boat, null)
      assert.ok(!s.rain && !s.shelter)
    }
  }
  assert.equal(homeEnvironment(104, 1).shallowEgret, null)
  assert.equal(homeEnvironment(170, 13).shallowEgret, null)
  assert.equal(homeEnvironment(165, 1).shallowEgret, null)
  assert.equal(low(homeEnvironment(165, 1)), 0)
})

test('逐日允许与雁同场，原有的白鹭、接水幼鸟和其他水面来客优先', () => {
  const year = createYear(0, 0)
  const scene = year(4324)
  assert.equal(scene.life, 'geese')
  assert.ok(scene.shallowEgret > .4 && scene.shallowEgret < .6 && low(scene) === 1)
  assert.equal(scene.boat, null)
  assert.deepEqual(year(4324), scene)
  for (const [seed, t, life] of [[0, 4204, 'egret'], [8, 2472, 'egret'], [1, 3245.5, 'ducks'], [22, 2312, 'turtle']]) {
    const s = createYear(0, seed)(t)
    assert.equal(s.life, life)
    assert.equal(s.shallowEgret, null)
  }
  // 午后冰雹将至，扣除提前避雨的时间，晴窗不足四小时。
  assert.equal(createYear(0, 8)(2860).shallowEgret, null)
})

test('同一片退水的浅滩，有时捉到鱼，有时扑空', () => {
  const hunt = seed => {
    const s = homeEnvironment(165.46875, seed)
    assert.ok(s.shallowEgret > .4 && low(s) === 1)
    return egretVisit({ ...s, life: 'egret', titleScreen: true })
  }
  assert.equal(hunt(13).caught, true)
  assert.equal(hunt(5).caught, false)
  assert.equal(hunt(8).child, true)
})
