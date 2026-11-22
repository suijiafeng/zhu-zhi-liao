import assert from 'node:assert/strict'
import test from 'node:test'
import { createGameState, resetRound } from '../src/game/state.js'
import { stepReactions } from '../src/game/environment/interactions.js'
import { shadowPose } from '../src/game/environment/shadowCat.js'

test('闲甩第三圈扑影，蝉影越过猫爪，先后翻看两只肉垫', () => {
  for (const direction of [-1, 1]) {
    const game = createGameState('leisure')
    game.environment.weather = 'clear'
    game.direction = direction
    game.speed = 2 * Math.PI / 40
    const frames = []
    for (let i = 0; i < 305; i++) {
      stepReactions(game)
      frames.push(shadowPose(game.reactions.chase))
    }
    assert.ok(Math.abs(frames[9].watch) > .9 && !frames[9].reach)
    assert.ok(frames[69].crouch === 1 && !frames[69].reach)
    assert.ok(frames[120].reach === 1 && frames[120].shadowY === -6)
    assert.ok(frames[128].onPaws && frames[149].shadowY < -40)
    assert.ok(frames[179].first && !frames[179].second)
    assert.ok(frames[226].second && !frames[226].first)
    assert.equal(frames.at(-1), undefined)
    assert.equal(game.event, null)
    assert.equal(game.score, 0)
  }
})

test('风暴、停手和切换模式不会凭空触发扑影，减少动态时不跳跃', () => {
  const game = createGameState('leisure')
  const spin = n => { for (let i = 0; i < n; i++) stepReactions(game) }
  game.speed = .2
  game.environment.weather = 'thunderstorm'
  spin(99)
  assert.ok(!game.reactions.chase)
  game.environment.weather = 'clear'
  spin(86)
  assert.ok(shadowPose(game.reactions.chase).y < 0)
  assert.ok(!shadowPose(game.reactions.chase, true).y)
  game.speed = 0
  spin(31)
  assert.ok(!game.reactions.chase)
  resetRound(game, 'classic')
  game.speed = .2
  spin(170)
  assert.ok(!game.reactions.chase)
})
