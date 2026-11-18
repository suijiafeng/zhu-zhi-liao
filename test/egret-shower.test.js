import test from 'node:test'
import assert from 'node:assert/strict'
import { homeEnvironment } from '../src/game/environment/home.js'
import { egretVisit } from '../src/game/environment/riverLife.js'
import { createYear } from '../src/game/environment/year.js'

test('快览和逐日里，幼鹭接水前下过雨，浅滩留给母子直到离场', () => {
  for (const [at, time] of [[t => homeEnvironment(t, 8), 84], [createYear(0, 8), 2472]]) {
    const scene = at(time)
    assert.ok(scene.egretShower && !scene.rain && scene.lifeAlpha === 1)
    assert.ok(egretVisit({ ...scene, titleScreen: true }).child)
    assert.ok(Array.from({ length: 23 }, (_, i) => at(time - i)).some(s => s.rain))
    for (let t = time - 12; t <= time + 12; t += .2) {
      const frame = at(t)
      if (!frame.egretShower) continue
      assert.equal(frame.life, 'egret')
      assert.equal(frame.boat, null)
    }
    assert.deepEqual(at(time), scene)
  }
})
