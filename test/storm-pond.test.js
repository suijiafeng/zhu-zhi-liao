import test from 'node:test'
import assert from 'node:assert/strict'
import { frogPadAfterStorm, stormPad, stormStone } from '../src/game/environment/pond.js'
import { drawPond } from '../src/game/draw/pond.js'
import { dockLayout } from '../src/game/draw/dock.js'
import { baskingSite, drawBaskingStone } from '../src/game/draw/stormPond.js'
import { turtle } from '../src/game/draw/wildlife/water.js'

function scene(seconds, days = seconds / 24, after = seconds - 26) {
  return {
    titleScreen: true, season: 'summer', plantSeed: 0, darkness: .2,
    w: 390, h: 844, shore: 473, dock: dockLayout(390, 844, 473),
    stormStory: { day: 193.5, seconds, days, after },
  }
}

test('荷叶掀起翻面，退水后低垂带折痕，次年春天长新叶', () => {
  assert.equal(stormPad(scene(-2)), undefined)
  assert.ok(stormPad(scene(0)).angle < Math.PI / 2)
  const flip = stormPad(scene(.82))
  const bounce = stormPad(scene(2.1))
  assert.ok(flip.angle > bounce.angle && bounce.angle > Math.PI / 2)
  const old = stormPad(scene(32, 40))
  assert.ok(old.angle > bounce.angle && old.bruise > bounce.bruise)
  assert.equal(stormPad(scene(250, 231)), undefined)
})

test('当年受损后青蛙换一片完整叶，非风暴、对局及翌春不换', () => {
  for (const pad of [0, 1, 2]) {
    const next = frogPadAfterStorm(scene(1), pad)
    assert.ok(next !== pad && next < 2)
    assert.equal(frogPadAfterStorm(scene(56, 65), pad), next)
    for (const s of [scene(-1), scene(250, 231), { ...scene(1), titleScreen: false }, { stormStory: null }]) {
      assert.equal(frogPadAfterStorm(s, pad), pad)
    }
  }
})

function paint(s, withTurtle = false) {
  const stack = [], fills = []
  const ctx = new Proxy({
    globalAlpha: 1,
    save() { stack.push(this.globalAlpha) },
    restore() { this.globalAlpha = stack.pop() },
    fill() { if (this.globalAlpha > 0) fills.push(this.fillStyle) },
    createLinearGradient() { return { addColorStop() {} } },
  }, { get: (obj, key) => obj[key] ?? ((...args) => assert.ok(args.every(Number.isFinite))) })
  s.baskingSite = baskingSite(s)
  drawBaskingStone(ctx, s, s.stormStory.seconds)
  if (withTurtle) {
    ctx.save()
    ctx.globalAlpha *= s.lifeAlpha ?? 1
    turtle(ctx, s, 1, { alarm: 10 })
    ctx.restore()
  }
  drawPond(ctx, s, s.stormStory.seconds, () => .7)
  assert.equal(ctx.globalAlpha, 1)
  assert.equal(stack.length, 0)
  return fills
}

test('小橙鱼藏到细枝下，快览清晨游出，逐日无需等到数周后的晴天', () => {
  const fish = '#ff8c26'
  assert.equal(paint(scene(-3)).includes(fish), false)
  assert.ok(paint(scene(2)).includes(fish))
  assert.ok(paint(scene(26, 33)).includes(fish))
  assert.equal(paint(scene(32, 40)).includes(fish), false)
  assert.equal(paint({ ...scene(21, .875, -900), dayIndex: 194 }).includes(fish), false)
})

test('水涨没石，水退留泥，秋天泥线渐褪', () => {
  assert.equal(stormStone(scene(-4)), undefined)
  const high = stormStone(scene(3))
  assert.equal(high.rise, 1)
  assert.equal(high.mud, 0)
  const low = stormStone(scene(31, 41))
  assert.equal(low.rise, 0)
  assert.equal(low.mud, 1)
  const autumn = stormStone({ ...scene(64, 71), season: 'autumn' })
  assert.equal(autumn.alpha, 0)
  assert.ok(autumn.mud > 0 && autumn.mud < low.mud)
  assert.equal(stormStone(scene(90, 100)), undefined)
})

test('有龟和无龟共用一块石头，未出场的龟不挡空石', () => {
  const s = { ...scene(31, 41), life: 'turtle' }
  const rocks = (s, turtle) => paint(s, turtle).filter(fill => fill === '#737a72').length
  assert.equal(rocks({ ...s, lifeAlpha: 0 }, false), 1)
  assert.equal(rocks({ ...s, lifeAlpha: .5 }, true), 1)
  assert.equal(rocks(s, true), 1)
  assert.equal(rocks({ ...s, stormStory: scene(3).stormStory }, true), 0)
  assert.equal(rocks({ ...s, life: null, titleScreen: false }, false), 0)
})
