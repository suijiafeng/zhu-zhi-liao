import assert from 'node:assert/strict'
import test from 'node:test'
import { previewFor } from '../src/game/environment/preview.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { fishingAt } from '../src/game/environment/fishing.js'
import { chairVisit } from '../src/game/environment/rockingChair.js'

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

test('鸭群只为成长和让船再过河，普通年份渡船只选一班', () => {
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
        default: assert.equal(seasons.length, 1)
      }
      if (year !== 0 && (year < 16 || year > 20) && year !== 4) assert.equal(crossings.length, 1)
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
