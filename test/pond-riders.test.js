import test from 'node:test'
import assert from 'node:assert/strict'
import { turtleVisit } from '../src/game/environment/pondVisits.js'
import { homeEnvironment } from '../src/game/environment/home.js'

test('短访和晴夏长留都先登背再打盹，浮萍碰脚才醒，起飞后小龟潜水', () => {
  const sunny = homeEnvironment(95, 1)
  assert.equal(sunny.life, 'turtle')
  for (const duration of [4, 7, sunny.lifeDuration]) {
    const frames = Array.from({ length: Math.ceil(duration * 60) }, (_, i) => turtleVisit(i / 60, duration, true))
    const order = ['hop', 'next', 'perch', 'nap', 'drift', 'contact', 'wake', 'depart', 'dive']
    let previous = -1
    for (const key of order) {
      const start = frames.findIndex(({ rider }) => rider[key] > .4)
      assert.ok(start > previous, key)
      previous = start
    }
    assert.ok(frames.every(({ climb, rider }) => !climb || !rider.perch))
    assert.ok(frames.some(({ slide, rider }) => slide === 1 && rider.nap === 1 && rider.drift > .3))
    assert.ok(frames.some(({ rider }) => rider.drift === 1 && rider.wake === 1 && !rider.depart))
    assert.equal(frames.at(-1).rider.depart, 1)
    assert.equal(turtleVisit(duration / 2, duration).rider, null)
  }
})
