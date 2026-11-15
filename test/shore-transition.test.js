import assert from 'node:assert/strict'
import test from 'node:test'
import { villageLayers } from '../src/game/draw/villageLayer.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { previewYear } from '../src/game/environment/seasons.js'

function weights(scene) {
  const frames = villageLayers(scene)
  const total = frames.reduce((sum, frame) => sum + frame.alpha, 0)
  assert.ok(Math.abs(total - 1) < 1e-9)
  return new Map(frames.map(f => [[f.season, f.stage, f.night].join('/'), f.alpha]))
}

test('快览的花期、叶色、昼夜和四季交接都经过中间画面', () => {
  let previous = weights(homeEnvironment(0))
  const stages = new Set()
  for (let tick = 1; tick <= previewYear * 24; tick++) {
    const current = weights(homeEnvironment(tick / 24))
    for (const key of new Set([...previous.keys(), ...current.keys()])) {
      const delta = Math.abs((current.get(key) ?? 0) - (previous.get(key) ?? 0))
      assert.ok(delta < .03, key + ' at ' + tick / 24)
      if (current.size > 1) stages.add(key.split('/')[1])
    }
    previous = current
  }
  for (const stage of ['buds', 'bloom', 'turning', 'gold', 'sparse', 'bare', 'snow']) {
    assert.ok(stages.has(stage), stage)
  }
})

test('冬日黄昏的积雪从无到有，雪线两侧的屋顶不会跳色', () => {
  const at = snowCover => weights({ season: 'winter', snowCover, darkness: .5 })
  assert.equal(at(0).get('winter/bare/false'), .5)
  assert.equal(at(.15).size, 4)
  assert.equal(at(.6).get('winter/snow/true'), .5)
  const before = at(.1499)
  for (const [key, value] of at(.1501)) assert.ok(Math.abs(value - before.get(key)) < .001)
})
