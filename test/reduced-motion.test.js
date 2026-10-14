import test from 'node:test'
import assert from 'node:assert/strict'
import { createGameState, resetRound } from '../src/game/state.js'
import { drawFrame } from '../src/game/draw/scene.js'

function render(S) {
  const colors = [], translations = [], fills = [], text = []
  const gradient = { addColorStop(offset, color) { colors.push(color) } }
  const ctx = new Proxy({
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    translate(x, y) { translations.push([x,y]) },
    fillRect(x,y,w,h) { fills.push([ctx.fillStyle,x,y,w,h]) },
    fillText(message) { text.push(message) },
  }, { get: (o,k) => o[k] ?? (() => {}), set: (o,k,v) => { o[k] = v; return true } })
  drawFrame(ctx, S)
  return { colors, translations, fills, text }
}

test('reduced motion removes full-screen disturbance without removing fever feedback', () => {
  const S = createGameState('classic')
  S.mod = {}
  S.shake = 9
  S.shakeX = 1.234
  S.shakeY = -1.234
  S.flash = 1
  S.fever = 100
  S.speed = .2
  S.zone = {lo:.1,hi:.3}
  S.tick = 21
  const normal = render(S)
  assert.ok(normal.colors.includes('hsl(42, 45%, 82%)'))
  assert.deepEqual(normal.translations[0], [1.234,-1.234])
  assert.ok(normal.fills.some(f => f[0] === 'rgba(255,255,240,0.55)'))
  S.reducedMotion = true
  const reduced = render(S)
  assert.ok(reduced.colors.includes('#f8d7a7'))
  assert.ok(!reduced.translations.some(([x,y])=>x===1.234&&y===-1.234))
  assert.ok(!reduced.fills.some(f => f[0] === 'rgba(255,255,240,0.55)'))
  assert.deepEqual(reduced.text, normal.text)
  S.tick = 22
  assert.ok(render(S).colors.includes('#f8d7a7'))
  assert.ok(!render(S).colors.includes('hsl(44, 45%, 82%)'))
  resetRound(S, 'endless')
  assert.equal(S.reducedMotion,true)
})
