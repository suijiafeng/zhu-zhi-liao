import assert from 'node:assert/strict'
import test from 'node:test'
import { egretLesson } from '../src/game/environment/pondVisits.js'

test('大白鹭先迈步，小鱼躲进石缝，第一滴水落下时幼鸟还悬着脚', () => {
  const start = egretLesson(.28), steps = egretLesson(.38)
  assert.ok(start.adult === 1 && start.chick < .5)
  assert.ok(steps.adultWave > steps.chickWave && steps.chickWave > 0 && steps.hide > 0)
  const pause = egretLesson(.44)
  assert.ok(pause.hide === 1 && !pause.peek && !pause.escape)
  const splash = egretLesson(.51)
  assert.equal(splash.firstFall, 1)
  assert.ok(splash.dropWave > 0 && splash.dropWave < 1)
  assert.ok(splash.lift === 1 && splash.lookDown > .85)
})

test('幼鸟接到第二滴水时，青蛙已转身，小橙鱼从脚边逃脱', () => {
  for (const duration of [4, 5, 10.3515625]) {
    const frames = Array.from({ length: Math.ceil(30 * duration) }, (_, i) => egretLesson(i / 30 / duration))
    const catchDrop = frames.find(f => f.catchFall === 1 && f.swallow < .5)
    assert.ok(catchDrop && catchDrop.turn === 1 && catchDrop.open > .5 && catchDrop.lookUp === 1)
    assert.ok(frames.some(f => f.escape > .3 && f.escape < .7 && f.swallow === 1))
    const end = frames.at(-1)
    assert.ok(!end.open && !end.lift && !end.lookUp && end.escape === 1)
  }
})
