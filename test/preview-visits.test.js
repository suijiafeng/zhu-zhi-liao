import assert from 'node:assert/strict'
import test from 'node:test'
import { previewCount, previewFor } from '../src/game/environment/preview.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { fishingAt } from '../src/game/environment/fishing.js'
import { chairVisit } from '../src/game/environment/rockingChair.js'
import { previewSeconds, previewYear } from '../src/game/environment/seasons.js'

test('一轮里的普通来客只来一次，浅滩和龟背也算出场', () => {
  for (let seed = 0; seed < 16; seed++) {
    for (let year = 0; year < 60; year++) {
      const { visits, highlights, shallows } = previewFor(seed, year)
      const guests = visits.map(v => v.life).filter(life => life !== 'ducks')
      if (guests.includes('turtle')) guests.push('sparrow')
      assert.ok(shallows.length <= 1)
      if (shallows.length && !highlights.some(([, , d]) => d.egretShower)) guests.push('egret')
      assert.equal(new Set(guests).size, guests.length, [seed, year, ...guests].join('/'))
      assert.ok(visits.every((v, i) => i === 0 || v.start >= visits[i - 1].end))
    }
  }
})

test('相邻两轮错开来客和岸上的人，只让换位的鸭群和白额等鱼的两幕接着演', () => {
  for (let seed = 0; seed < 16; seed++) {
    let last = new Set()
    for (let year = 0; year <= 120; year++) {
      const { visits, shallows, crossings, fishing, rest } = previewFor(seed, year)
      const cast = new Set(visits.map(v => v.life))
      if (shallows.length) cast.add('egret')
      if (cast.has('turtle')) cast.add('sparrow')
      assert.ok(cast.size >= 3, [seed, year, ...cast].join('/'))
      if (crossings.length) cast.add('ferry')
      if (rest || fishing.some(Boolean)) cast.add('angler')
      const repeated = [...cast].filter(life => last.has(life))
      const expected = []
      if ([3, 4].includes(year % 6)) expected.push('ducks')
      if (year % 16 === 14) expected.push('koi')
      assert.deepEqual(repeated.sort(), expected, [seed, year].join('/'))
      last = cast
    }
  }
})

test('任意年份可直接打开，跨过组合表末尾也能接回相同的来客和动作', () => {
  for (const year of [1, 14, 60, previewCount, 1000000]) {
    const seed = 13
    const { start, end, life } = previewFor(seed, year).visits[0]
    const t = year * previewYear + ((start + end) / 2 - 4) * previewSeconds / 24
    const original = homeEnvironment(t, seed)
    assert.equal(original.life, life)
    assert.ok(Math.abs(original.lifeProgress - .5) < 1e-6)
    homeEnvironment(t + previewYear, seed)
    homeEnvironment(0, 8)
    const previous = homeEnvironment(t - previewYear, seed)
    assert.deepEqual(homeEnvironment(t, seed), original)
    assert.notEqual(previous.plantSeed, original.plantSeed)
  }
})

test('鸭群只为成长和让船再过河，渡船隔年出现', () => {
  for (let seed = 0; seed < 16; seed++) {
    for (let year = 0; year < 60; year++) {
      const { visits, crossings } = previewFor(seed, year)
      const ducks = visits.filter(v => v.life === 'ducks')
      const ferry = crossings.find(c => c.duckEnd != null)
      if (ferry) assert.ok(ducks.some(d => d.start < ferry.start && d.end === ferry.duckEnd))
      const seasons = ducks.map(d => Math.floor(d.start / 24))
      switch (year % 6) {
        case 0: assert.deepEqual(seasons, [0, 1, 2]); break
        case 2: assert.deepEqual(seasons, [1]); break
        case 3: assert.deepEqual(seasons, [0, 1]); break
        case 4: assert.deepEqual(seasons, ferry ? [0, 1] : [0]); break
        default: assert.deepEqual(seasons, [])
      }
      if (year % 2) assert.equal(crossings.length, 0)
      else if ([0, 4, 20].includes(year)) assert.ok(crossings.length >= 1)
      else assert.equal(crossings.length, 1)
    }
  }
})

test('快览优先留给与船夫相遇的钓期，同一年最多坐一次摇椅', () => {
  for (const seed of [0, 1, 8, 13]) {
    for (let year = 0; year < 60; year++) {
      const scenes = [15, 79, 175, 232].map(t => ({
        ...homeEnvironment(year * 300 + t, seed), titleScreen: true,
      }))
      assert.ok(scenes.filter(chairVisit).length <= 1)
      const fishing = scenes.filter(fishingAt)
      if (fishing.length > 1) {
        const { crossings } = previewFor(seed, year)
        for (const scene of fishing) {
          assert.ok(crossings.some(c => Math.floor(c.start / 24) === scenes.indexOf(scene)))
        }
      }
    }
  }
})
