import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGameState } from '../src/game/state.js'
import { createEventHelpers } from '../src/game/events.js'
import { stepGame } from '../src/game/simulation.js'
import { MODS } from '../src/game/scenarios.js'
import { setMuted } from '../src/audio/context.js'

setMuted(true)

test('a same-frame 18-hit celebration and random rosin event leave only the action visible', () => {
  const S = createGameState('classic')
  S.mod = MODS.find((mod) => mod.id === 'plain')
  S.zone = { lo: .12, hi: .28 }
  S.speed = .2
  S.combo = 17
  S.inZoneFrames = 29
  S.eventCooldown = 0
  const helpers = createEventHelpers(S)
  const originalRandom = Math.random
  try {
    Math.random = () => .99
    stepGame(S, helpers, 1000 / 60, true)
  } finally {
    Math.random = originalRandom
  }
  assert.equal(S.combo, 18)
  assert.equal(S.score, 75)
  assert.equal(S.event.type, 'rosin')
  assert.equal(S.toasts.length, 1)
  assert.match(S.toasts[0].text, /松香出现/)
  stepGame(S, helpers, 2000 / 60, true)
  assert.equal(S.event, null)
  assert.equal(S.stats.rosins, 1)
  assert.equal(S.toasts.length, 1)
  assert.match(S.toasts[0].text, /蹭到松香/)
})

test('a danger or event toast is never covered by a lower-priority message, and expires normally', () => {
  const S = createGameState('classic')
  const helpers = createEventHelpers(S)
  const { addToast } = helpers
  addToast('18 连拍！', false, 'celebration')
  assert.equal(S.toasts[0].text, '18 连拍！')
  addToast('老爷爷睡着了，掐线保持安静', true, 'event')
  addToast('节奏变了，跟上！')
  addToast('24 连拍！', false, 'celebration')
  assert.equal(S.toasts.length, 1)
  assert.match(S.toasts[0].text, /老爷爷睡着/)
  addToast('甩太猛，线断了！', true, 'danger')
  addToast('接住金蝉！+500', true, 'event')
  assert.equal(S.toasts[0].text, '甩太猛，线断了！')
  for (let i = 0; i < 75; i++) stepGame(S, helpers, i * 1000 / 60, false)
  assert.equal(S.toasts.length, 0)
  addToast('30 连拍！', false, 'celebration')
  assert.equal(S.toasts[0].text, '30 连拍！')
  addToast('狂欢结束，稳住节奏')
  addToast('哇声一片！狂欢 ×2', true)
  assert.equal(S.toasts.length, 1)
  assert.equal(S.toasts[0].text, '哇声一片！狂欢 ×2')
})

test('ordinary progress messages remain visible in practice and leisure', () => {
  for (const mode of ['practice', 'leisure']) {
    const S = createGameState(mode)
    const { addToast } = createEventHelpers(S)
    addToast('听，它唱起来了！')
    assert.equal(S.toasts.length, 1)
    addToast('找回节奏，手感正好！')
    assert.equal(S.toasts.length, 1)
    assert.equal(S.toasts[0].text, '找回节奏，手感正好！')
  }
})
