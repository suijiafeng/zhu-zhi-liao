import test from 'node:test'
import assert from 'node:assert/strict'
import { homeEnvironment } from '../src/game/environment/home.js'
import { createYear } from '../src/game/environment/year.js'
import { pondWater } from '../src/game/environment/pond.js'
import { egretVisit } from '../src/game/environment/riverLife.js'
import { dockLayout } from '../src/game/draw/dock.js'
import { baskingSite } from '../src/game/draw/stormPond.js'
import { createWildlife } from '../src/game/draw/wildlife.js'
import { shallowStalk, drawShallowWater } from '../src/game/draw/wildlife/shallowEgret.js'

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

function autumn(w, h) {
  const shore = Math.round(h * (h > w ? .809 : .761))
  const scene = { ...homeEnvironment(165.46875, 13), w, h, shore, dock: dockLayout(w, h, shore),
    quiet: true, titleScreen: true, motion: { scare: 0 } }
  return { ...scene, baskingSite: baskingSite(scene) }
}

test('鹭喙落在石头右边的薄水里，前脚落地后不滑步，对局第二次探喙不退回起点', () => {
  for (const [w, h] of [[1600, 1000], [850, 1840], [1000, 1000]]) {
    const site = autumn(w, h).baskingSite
    const bird = shallowStalk(site, 2.5, false)
    const tip = (bird.x - site.x) / site.scale - 45
    assert.ok(tip > 66 && tip < 82)
    assert.ok(Math.abs(bird.y - site.y) < 3 * site.scale)
    const chick = shallowStalk(site, 2, true)
    assert.ok(chick.x > bird.x + 55 * site.scale && chick.y < bird.y)
    for (const age of [1.47, 1.8, 1.96]) {
      const step = shallowStalk(site, age, false)
      assert.ok(Math.abs(step.x - step.spread * site.scale - bird.x) < 1e-8)
    }
    assert.equal(shallowStalk(site, 0, false, 5).x, bird.x)
  }
})

test('浅滩单独计时，涨水、开船或避雨时不再加画一只白鹭', () => {
  const s = { ...autumn(1600, 1000), life: null, lifeAlpha: 0 }
  function painted(scene) {
    const wildlife = createWildlife(scene)
    const colors = []
    const ctx = new Proxy({ globalAlpha: 1, fill() { if (this.globalAlpha > 0) colors.push(this.fillStyle) } },
      { get: (target, key) => target[key] ?? (() => {}) })
    wildlife.prepare(0)
    wildlife.water(ctx, 0)
    return colors
  }
  for (const p of [.499, .501, .61]) {
    const colors = painted({ ...s, shallowEgret: p })
    assert.equal(colors.filter(c => c === '#ff902c').length, 1)
    assert.equal(colors.filter(c => c === '#f3b42d').length, 1)
  }
  for (const change of [{ dryDay: false }, { boat: 'sampan' }, { shelter: .4 }]) {
    const scene = { ...s, ...change }
    assert.deepEqual(painted({ ...scene, baskingSite: baskingSite(scene) }), [])
  }
})

test('橙鱼不会随着白鹭迈步倒游或盖在石面上，觅食最后一刻仍到喙下', () => {
  const site = autumn(1600, 1000).baskingSite
  let previous = 0
  for (let i = 66; i < 150; i++) {
    const age = i / 60
    const bird = shallowStalk(site, age, false)
    let x, y
    const ctx = new Proxy({
      globalAlpha: 1,
      translate(dx, dy) {
        x = (bird.x - site.x) / site.scale + dx
        y = (bird.y - site.y) / site.scale + dy
      },
    }, { get: (target, key) => target[key] ?? (() => {}) })
    drawShallowWater(ctx, age, bird, true)
    assert.ok(x >= previous - 1e-9)
    assert.ok(x > 76 || y > 7)
    previous = x
  }
  assert.ok(Math.abs(previous - 81) < 1e-9)
})
