import assert from 'node:assert/strict'
import test from 'node:test'
import { inheritanceAt } from '../src/game/environment/inheritance.js'
import { daysPerYear, seasons } from '../src/game/environment/seasons.js'

const at = year => inheritanceAt(seasons.spring.start - 1 + year * daysPerYear)

test('先让出握位，再一同握稳，跨过春初老人松手，中途回来能接上', () => {
  const pass = d => at(60 + d / daysPerYear).handover
  assert.equal(at(0).handover, undefined)
  assert.equal(pass(-15), undefined)
  assert.ok(pass(-11).offer > 0 && !pass(-11).take)
  for (const day of [-2, 0, 2]) assert.ok(pass(day).take === 1 && !pass(day).release)
  assert.ok(pass(6).release > 0 && pass(6).release < 1)
  assert.ok(pass(11).release === 1 && pass(11).settle > 0)
  assert.equal(pass(15), undefined)
  assert.deepEqual(at(120).handover, pass(0))
})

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
