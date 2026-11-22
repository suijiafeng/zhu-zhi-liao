import assert from 'node:assert/strict'
import test from 'node:test'
import { fishingAt } from '../src/game/environment/fishing.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { chairVisit } from '../src/game/environment/rockingChair.js'
import { previewYear } from '../src/game/environment/seasons.js'
import { createYear } from '../src/game/environment/year.js'

const preview = (year, t, seed = 1) => ({
  ...homeEnvironment((year - 1) * previewYear + t, seed), titleScreen: true,
})

test('柳下的老人离开以后空椅多年，第五十年孩子接过摇椅，也等来下一双小手', () => {
  const first = chairVisit(preview(1, 92))
  assert.ok(first.elder && first.child && first.seated === 1)
  for (let year = 17; year < 50; year++) assert.equal(chairVisit(preview(year, 92)), null)
  const next = chairVisit(preview(50, 92))
  assert.ok(!next.elder && !next.child && next.seated === 1)
  const last = chairVisit(preview(60, 82, 0))
  assert.ok(!last.elder && last.child && last.grey > next.grey)
  assert.equal(chairVisit({ ...preview(1, 92), titleScreen: false }), null)
})

test('快览留足走近、打盹和回屋的时间，孩子举竿后老人睁眼', () => {
  const at = t => chairVisit(preview(1, t))
  assert.equal(at(67), null)
  assert.ok(at(71).walk > 0 && !at(71).leaving)
  assert.equal(at(86).nap, 1)
  assert.equal(at(93).nap, 0)
  for (let t = 80; t <= 97; t++) assert.equal(at(t).seated, 1)
  assert.ok(at(105).walk > 0 && at(105).leaving)
  assert.equal(at(109), null)
})

test('快览和逐日都避开整趟垂钓，当天没有人同时走两条路', () => {
  function check(samples) {
    let rested = 0, fished = 0
    for (const day of samples) {
      const sat = day.some(s => chairVisit(s)?.seated === 1)
      const cast = day.some(s => fishingAt(s)?.cast === 1)
      if (sat) rested++
      if (cast) fished++
      assert.ok(!day.some(s => chairVisit(s)) || !day.some(s => fishingAt(s)))
    }
    assert.ok(rested > 0 && fished > 0)
  }
  check(Array.from({ length: 8 }, (_, seed) =>
    Array.from({ length: 70 }, (_, t) => preview(1, t + 64, seed))))
  const year = createYear(0, 1)
  const days = new Map()
  for (let t = 0; t < 24 * 60; t++) {
    const sample = { ...year(t), titleScreen: true }
    if (!days.has(sample.dayIndex)) days.set(sample.dayIndex, [])
    days.get(sample.dayIndex).push(sample)
  }
  check(days.values())
})
