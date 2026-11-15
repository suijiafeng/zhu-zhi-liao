import assert from 'node:assert/strict'
import test from 'node:test'
import { nestAt } from '../src/game/environment/nest.js'
import { daysPerYear, seasons } from '../src/game/environment/seasons.js'

const nest = (year, day) => nestAt({
  worldSeed: 0, worldDay: seasons.spring.start - 1 + year * daysPerYear + day,
})

test('旧巢跨春保留泥层和缺口，春燕补泥后夏天育雏，秋天留空巢', () => {
  const winter = nest(0, daysPerYear - .01)
  assert.deepEqual(nest(1, 0).layers, winter.layers)
  assert.equal(nest(1, 0).chip, winter.chip)
  assert.ok(nest(1, 43).layers.at(-1).wet > 0)
  assert.equal(nest(1, 125).chip, 0)
  assert.equal(nest(1, 125).young, 1)
  assert.equal(nest(1, 200).young, 0)
})

test('换代后新旧绒羽分别留在两侧，跨过许多年也只取最近几圈泥', () => {
  const years = Array.from({ length: 8 }, (_, i) => nest(i, 125).layers)
  assert.ok(years.some(layers => layers[0].side !== layers.at(-1).side))
  assert.deepEqual(nest(100000, 125).layers.map(l => l.spring), [99999, 100000])
})
