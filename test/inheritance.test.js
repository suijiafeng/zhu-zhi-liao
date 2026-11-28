import assert from 'node:assert/strict'
import test from 'node:test'
import { inheritanceAt, openingGrip } from '../src/game/environment/inheritance.js'
import { daysPerYear, seasons } from '../src/game/environment/seasons.js'

const at = year => inheritanceAt(seasons.spring.start - 1 + year * daysPerYear)

test('交接中途开局，小手握稳后长辈才退出，年历原样保留', () => {
  const pass = d => at(60 + d / daysPerYear)
  assert.equal(openingGrip(at(3), 0), null)
  assert.equal(openingGrip(pass(-11), 0), null)
  const taking = pass(-7)
  assert.equal(openingGrip(taking, 0).alpha, taking.handover.take)
  assert.equal(openingGrip(taking, 18).main, taking.handover.child)
  for (const d of [-2, 0, 2, 6]) {
    const owner = pass(d)
    for (const reduce of [false, true]) {
      const start = openingGrip(owner, 0, reduce)
      const mid = openingGrip(owner, 39, reduce)
      const end = openingGrip(owner, 72, reduce)
      assert.equal(start.main, owner.handover.child)
      assert.equal(start.alpha, 1 - owner.handover.release)
      assert.ok(mid.alpha < start.alpha && mid.alpha > 0)
      assert.equal(end.alpha, 0)
      assert.equal(Math.abs(end.reach), 0)
      if (reduce) assert.equal(mid.offset, start.offset)
      else assert.ok(mid.offset > start.offset)
    }
    assert.deepEqual(owner, pass(d))
  }
})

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
