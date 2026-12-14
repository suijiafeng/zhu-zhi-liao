import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareFisher } from '../src/game/draw/bankAngler.js'
import { prepareBoat } from '../src/game/draw/boat.js'
import { dockLayout } from '../src/game/draw/dock.js'
import { traceInsect } from '../src/game/draw/wildlife/insects.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { homeGrip } from '../src/game/grip.js'

test('夏渡过钓位，蜻蜓在船外的水面点出一圈涟漪', () => {
  for (const [w, h] of [[850, 1840], [1000, 1000], [1778, 1000], [2560, 1000]]) {
    const shore = Math.round(h * (h > w ? .809 : .761))
    const dock = dockLayout(w, h, shore)
    const state = { dt: 1 / 24, alarm: 10, approach: 0 }
    for (let i = 0; i <= 24; i++) {
      const t = 84.3 + i / 24
      const s = { ...homeEnvironment(t), w, h, shore, dock, titleScreen: true, quiet: true, motion: {} }
      s.fishing = prepareFisher(s)
      traceInsect(s, s.lifeAge, state)
      const boat = prepareBoat(s, t)
      assert.ok(state.y - 20 * state.scale > boat.y)
      if (state.ring) assert.ok(state.ring.y > boat.y && state.ring.y < h)
    }
    assert.ok(state.ring)
    const grip = homeGrip(w, h)
    assert.ok(state.ring.x + 35 * state.ring.scale < grip.x + grip.dx - .08 * Math.min(w, h))
  }
})
