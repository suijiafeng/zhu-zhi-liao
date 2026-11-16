import test from 'node:test'
import assert from 'node:assert/strict'
import { boatPass } from '../src/game/environment/boatPass.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { createYear } from '../src/game/environment/year.js'

test('夏日船夫收桨随水慢行，等队尾过桥再走，两种观景都能从中途接上', () => {
  for (const [at, start, end] of [[homeEnvironment, 66, 92], [createYear(0), 3116, 3133]]) {
    for (const [w, h] of [[850, 1840], [1778, 1000]]) {
      const pose = scene => boatPass({ ...scene, w, h, shore: h * .77 })
      let last, coasting, drifting, wait = 0, departed = false
      for (let i = start * 24; i < end * 24; i++) {
        const scene = at(i / 24)
        if (!scene.duckCrossing) continue
        assert.equal(scene.season, 'summer')
        assert.equal(scene.shelter, 0)
        const boat = pose(scene)
        if (last) assert.ok(boat.x > last.x)
        else assert.ok(boat.x < 0)
        if (scene.life === 'ducks') {
          assert.ok(boat.x + 109 * boat.maxScale < .45 * w)
          if (boat.rest === 1) {
            wait++
            // 抬桨后仍有惯性，随后只随水流缓慢前进。
            coasting ??= boat.x - last.x
            drifting = boat.x - last.x
            assert.equal(boat.greeting, 0)
          }
        } else if (boat.rest === 0 && boat.x > .55 * w) departed = true
        last = boat
      }
      assert.ok(drifting > 0 && drifting < coasting * .35)
      assert.ok(wait >= 24 && departed && last.x > w)
      const midway = (start + end) / 2
      const resume = at === homeEnvironment ? homeEnvironment : createYear(0)
      assert.deepEqual(pose(at(midway)), pose(resume(midway)))
    }
  }
})

test('另一些年份留给鸭群独游，白鹭探水时不加夏渡', () => {
  assert.ok(homeEnvironment(76).duckCrossing)
  assert.equal(homeEnvironment(376).boat, null)
  const egret = homeEnvironment(683)
  assert.equal(egret.life, 'egret')
  assert.equal(egret.boat, null)
})
