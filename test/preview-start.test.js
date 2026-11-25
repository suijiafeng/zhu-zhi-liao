import assert from 'node:assert/strict'
import test from 'node:test'
import { homeEnvironment } from '../src/game/environment/home.js'
import { previewStartSeconds } from '../src/game/environment/preview.js'
import { seedFor } from '../src/game/environment/random.js'
import { growingYear, previewAtDay, previewYear } from '../src/game/environment/seasons.js'

test('随机开场保留抽中的季节和时刻，包括第一年春初凌晨', () => {
  assert.ok(previewStartSeconds(8) < 0)
  const seasons = new Set()
  for (let seed = 0; seed < 256; seed++) {
    const start = previewStartSeconds(seed)
    const scene = homeEnvironment(start, seed)
    const original = homeEnvironment(seedFor(seed, 1) / 2 ** 32 * previewYear, seed)
    assert.equal(scene.yearIndex, 0)
    assert.equal(growingYear(scene.worldDay), 0)
    assert.equal(scene.season, original.season)
    assert.equal(scene.hour, original.hour)
    assert.ok(Math.abs(previewAtDay(scene.worldDay) - start) < 1e-8)
    seasons.add(scene.season)
  }
  assert.equal(seasons.size, 4)
})
