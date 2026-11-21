import assert from 'node:assert/strict'
import test from 'node:test'
import { inheritanceAt } from '../src/game/environment/inheritance.js'
import { daysPerYear, seasons } from '../src/game/environment/seasons.js'

const at = year => inheritanceAt(seasons.spring.start - 1 + year * daysPerYear)

test('同一个人先长大再添掌纹，旧竹知了随下一代继续记年', () => {
  const child = at(0), youth = at(9), adult = at(20), elder = at(55)
  assert.ok(child.size < youth.size && youth.size < adult.size)
  assert.ok(child.bracelet > youth.bracelet && adult.bracelet === 0)
  assert.ok(!adult.old && at(40).old > 0 && elder.old === 1)
  for (const years of [60, 120, 60000]) {
    assert.equal(at(years).generation, years / 60)
    assert.equal(at(years).size, child.size)
    assert.equal(at(years).years, years)
    assert.equal(at(years - .01).old, 1)
  }
})
