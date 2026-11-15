import assert from 'node:assert/strict'
import test from 'node:test'
import { riverResident } from '../src/game/environment/riverLife.js'
import { daysPerYear, seasons } from '../src/game/environment/seasons.js'

for (const [life, span] of [['koi', 32], ['turtle', 66]]) {
  test(life + ' keeps its markings as it grows, then gives way to the next generation', () => {
    const scene = { titleScreen: true, life, worldSeed: 0 }
    const spring = year => ({ ...scene, worldDay: seasons.spring.start - 1 + year * daysPerYear })
    const at = year => riverResident(spring(year))
    const start = span - at(0).age
    const young = at(start), adult = at(start + span - 1)
    assert.equal(young.age, 0)
    assert.equal(young.markings, adult.markings)
    assert.ok(young.grown < adult.grown && adult.grown <= 1)
    assert.notEqual(at(start + span).markings, adult.markings)
    const far = at(100000)
    assert.ok(far.age >= 0 && far.age < span)
    assert.deepEqual(far, riverResident({ ...spring(100000), yearIndex: 100000, dayOfYear: 60 }))
    assert.equal(riverResident({ ...spring(3), titleScreen: false }), undefined)
    assert.equal(riverResident(scene), undefined)
  })
}
