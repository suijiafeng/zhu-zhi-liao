import test from 'node:test'
import assert from 'node:assert/strict'
import { dockLayout } from '../src/game/draw/dock.js'
import { geese } from '../src/game/draw/wildlife/birds.js'

function flock(s, progress) {
  const birds = []
  const ctx = new Proxy({
    globalAlpha: 1,
    translate(x, y) { birds.push({ x, y }) },
    scale(k) { birds.at(-1).size ??= k },
  }, { get: (target, key) => target[key] ?? (() => {}) })
  geese(ctx, { ...s, lifeProgress: progress }, progress * 12.8125)
  return birds
}

test('all seven geese clear the title and the top edge as the lead changes', () => {
  for (const [w, h] of [[850, 1840], [850, 1063], [1000, 1000], [1778, 1000], [2600, 1000]]) {
    const shore = Math.round(h * (h > w ? .809 : .761))
    const scene = { w, h, shore, dock: dockLayout(w, h, shore), titleScreen: true, quiet: true }
    for (const yearIndex of [0, 1]) {
      const flight = { ...scene, yearIndex, changeLead: true }
      for (let i = 0; i <= 100; i++) {
        const birds = flock(flight, i / 100)
        assert.equal(birds.length, 7)
        for (const { x, y, size } of birds) {
          assert.ok(y > 40 * size)
          if (x > .26 * w && x < .73 * w) assert.ok(y + 40 * size < h * .15)
        }
      }
      const openSky = flock({ ...flight, quiet: false }, .5)
      assert.ok(openSky.every(bird => bird.y > .2 * shore && bird.y < .42 * shore))
    }
  }
})
