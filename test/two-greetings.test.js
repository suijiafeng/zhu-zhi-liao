import assert from 'node:assert/strict'
import test from 'node:test'
import { prepareFisher } from '../src/game/draw/bankAngler.js'
import { boatPass } from '../src/game/environment/boatPass.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { createYear } from '../src/game/environment/year.js'

function frame(environment, w = 1778, h = 1000) {
  const scene = { ...environment, w, h, shore: .78 * h, titleScreen: true, quiet: environment.dayIndex == null }
  scene.fishing = prepareFisher(scene)
  return { fishing: scene.fishing, ...boatPass(scene) }
}

function crossing(at, start, end, w, h) {
  const frames = []
  for (let i = start * 24; i < end * 24; i++) {
    const env = at(i / 24)
    if (!env.boat) continue
    const boat = frame(env, w, h)
    if (frames.length) assert.ok(boat.x > frames.at(-1).x)
    if (env.life === 'ducks') assert.equal(boat.greeting, 0)
    frames.push(boat)
  }
  return frames
}

function checkStory(frames, child) {
  const waves = frames.filter((b, i) => b.greeting > .5 && !(frames[i - 1]?.greeting > .5))
  assert.equal(waves.length, 2)
  const stages = child ? ['greeting', 'reply', 'pinch', 'raise', 'turn'] : ['greeting', 'reply', 'hat', 'pinch', 'turn']
  let last = -1
  for (const name of stages) {
    const index = frames.findIndex(b => b[name] > .5)
    assert.ok(index > last, name)
    last = index
  }
  assert.ok(waves[0].x < waves[0].fishing.x)
  assert.ok(waves[1].x > waves[1].fishing.x + 70 * waves[1].maxScale)
  assert.ok(waves[1].turn === 1 && waves[1].rest === 1)
  const pinch = frames.find(b => b.pinch === 1)
  assert.equal(pinch.fishing.child, child)
  assert.equal(pinch.lap, 1)
  assert.equal(pinch.hat, child ? 0 : 1)
  assert.equal(frames.at(-1).hat, 0)
}

test('第五年孩子捏空，第二十一年年轻人摘帽再捏，船夫回身才招第二回手', () => {
  for (const [w, h] of [[850, 1840], [1100, 1000], [1778, 1000]]) {
    for (const seed of [0, 5, 5716]) {
      for (const year of [4, 20]) {
        const t = year * 300
        checkStory(crossing(time => homeEnvironment(time, seed), t + 22, t + 40, w, h), year === 4)
      }
    }
  }
})

test('孩子随行时，夏渡先让鸭，秋渡在收竿前招手', () => {
  for (const [start, end] of [[1271, 1290], [1369, 1388]]) {
    checkStory(crossing(homeEnvironment, start, end, 850, 1840), true)
  }
})

test('逐日春渡在两代钓客身旁经过，从捏帽檐时重开仍接得上', () => {
  for (const [origin, start] of [[1200, 1245], [6000, 6888]]) {
    const at = createYear(origin)
    checkStory(crossing(at, start, start + 12), origin === 1200)
    const resumed = createYear(origin)
    for (let i = 0; i < 12 * 12; i++) {
      const t = start + i / 12
      const current = frame(at(t))
      if (current.pinch > .5) assert.deepEqual(frame(resumed(t)), current)
    }
  }
})

test('钓位空了四年，两次春渡都无人答礼，换过船夫也只招一回手', () => {
  for (let year = 16; year < 20; year++) {
    const frames = crossing(homeEnvironment, year * 300 + 22, year * 300 + 40)
    assert.equal(frames.length > 0, year % 2 === 0)
    assert.equal(frame(homeEnvironment(year * 300 + 30)).fishing, null)
    assert.ok(frames.every(b => !b.fishing && !b.reply && !b.greeting))
  }
  const next = crossing(homeEnvironment, 24022, 24040)
  assert.ok(next.some(b => b.greeting === 1))
  assert.ok(next.every(b => !b.turn && !b.hat))
})
