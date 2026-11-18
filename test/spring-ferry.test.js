import test from 'node:test'
import assert from 'node:assert/strict'
import { homeEnvironment } from '../src/game/environment/home.js'
import { createYear } from '../src/game/environment/year.js'

test('孩子两次来岸边的春天，快览和逐日都有赶得上招手的船', () => {
  for (const year of [4, 20]) {
    const start = year * 300
    const day = createYear(start)
    const preview = homeEnvironment(start + 30)
    assert.ok(preview.boat && preview.fishingWindow.end >= 19)
    assert.ok(Math.abs(preview.boatDuration * preview.boatProgress - preview.boatAge) < 1e-8)
    let paired = false
    for (let t = start; t < start + 70 * 24; t += 2) {
      const scene = day(t)
      if (!scene.boat) continue
      assert.ok(scene.boatDuration >= 6)
      assert.ok(Math.abs(scene.boatDuration * scene.boatProgress - scene.boatAge) < 1e-8)
      const depart = scene.solarHour - scene.boatAge
      const window = scene.fishingWindow
      if (window && depart >= window.start && depart + scene.boatDuration <= window.end - 2) paired = true
    }
    assert.ok(paired)
  }
})
