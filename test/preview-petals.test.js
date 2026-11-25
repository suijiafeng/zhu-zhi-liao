import assert from 'node:assert/strict'
import test from 'node:test'
import { homeEnvironment } from '../src/game/environment/home.js'

test('相邻两幕共用的花瓣不断流，来客仍分别进出', () => {
  for (const t of [20.625, 22.49, 22.5, 22.51, 24.375]) {
    const scene = homeEnvironment(t, 0)
    assert.equal(scene.waterside, 'petalEddy')
    assert.equal(scene.detailAlpha, 1)
    assert.equal(scene.life, t < 22.5 ? 'ducks' : 'swallow')
  }
  assert.equal(homeEnvironment(22.5, 0).lifeAlpha, 0)
  assert.equal(homeEnvironment(22.5, 1).waterside, 'willowFluff')
  assert.equal(homeEnvironment(22.5, 1).detailAlpha, 0)
})
