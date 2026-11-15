import assert from 'node:assert/strict'
import test from 'node:test'
import { prepareFisher } from '../src/game/draw/bankAngler.js'
import { boatPass, ferryAt } from '../src/game/environment/boatPass.js'
import { riverFamily } from '../src/game/environment/fishing.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { nestAt } from '../src/game/environment/nest.js'
import { createYear } from '../src/game/environment/year.js'

test('船夫先收桨，老人再答礼，竖屏和横屏都看得到完整交接', () => {
  for (const [w, h] of [[850, 1840], [850, 1133], [1778, 1000]]) {
    const scene = { titleScreen: true, quiet: true, w, h, shore: h * .78 }
    const first = {}
    let waited = 0
    for (let frame = -200; frame <= 1200; frame++) {
      Object.assign(scene, homeEnvironment(frame / 24))
      scene.fishing = prepareFisher(scene)
      if (scene.fishing?.cast === 1) waited++
      const boat = boatPass(scene)
      for (const key of ['rest', 'greeting', 'reply']) {
        if (boat[key] > .5) first[key] ??= frame
      }
    }
    assert.ok(waited >= 30 * 24)
    assert.ok(first.rest < first.greeting && first.greeting < first.reply)
    assert.equal(scene.fishing, null)
  }
})

test('石头空了四年，提旧篓的年轻人回来。船夫交接时保留原来的木板', () => {
  assert.ok(riverFamily(4).child && riverFamily(4).elder)
  for (let i = 16; i < 20; i++) assert.equal(riverFamily(i), null)
  assert.equal(riverFamily(20).elder, false)
  assert.equal(riverFamily(59).grey, 1)
  const ferry = yearIndex => ferryAt({ yearIndex, worldSeed: 5, titleScreen: true })
  let seen = false
  for (let i = 1; i < 90; i++) {
    const before = ferry(i - 1), after = ferry(i)
    if (before.successor === after.successor || !after.faded) continue
    assert.ok(before.grey > .9 && !after.grey)
    assert.equal(after.plank, before.plank)
    seen = true
  }
  assert.ok(seen)
})

test('同一年的幼燕离巢后再加入燕群，逐日来客留够完成动作的时间', () => {
  const year = createYear(0, 175)
  let chicks = false, flight = false, fishing = false
  for (let t = 0; t < 340 * 24; t++) {
    const scene = year(t)
    const nest = nestAt(scene)
    if (nest.young === 1) chicks = true
    if (nest.fledged === 1) {
      assert.ok(chicks && !nest.young)
      flight = true
    }
    if (scene.life) {
      assert.ok(scene.lifeDuration >= 4)
      assert.ok(Math.abs(scene.lifeDuration * scene.lifeProgress - scene.lifeAge) < 1e-8)
    }
    if (scene.fishingWindow && scene.solarHour >= scene.fishingWindow.start &&
        scene.solarHour < scene.fishingWindow.end) {
      assert.ok(scene.fishingWindow.end - scene.fishingWindow.start >= 7)
      assert.ok(scene.shelter < 1)
      fishing = true
    }
  }
  assert.ok(chicks && flight && fishing)
})
