import test from 'node:test'
import assert from 'node:assert/strict'
import { STORAGE } from '../src/game/constants.js'
import { dockCats } from '../src/game/environment/cats.js'
import { duckFamily } from '../src/game/environment/ducks.js'
import { wildlife } from '../src/game/environment/wildlife.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { dayAtPreview, previewAtDay } from '../src/game/environment/seasons.js'
import { createWorldClock } from '../src/game/environment/worldClock.js'
import { createYear } from '../src/game/environment/year.js'

const hour = 3_600_000
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`)

function storage(t, seconds, seed = 175) {
  let data = JSON.stringify({ seed, day: dayAtPreview(seconds), savedAt: 0 })
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => key === STORAGE.world ? data : null,
      setItem(key, value) {
        assert.equal(key, STORAGE.world)
        data = value
      },
    },
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  })
  return () => JSON.parse(data)
}

test('the two-minute preview and daily calendar share dates and growing years', () => {
  for (const time of [0, 24.99, 25, 55, 85, 101, 114.99, 115, 368]) {
    close(previewAtDay(dayAtPreview(time)), time)
    const year = createYear(time, 175)
    for (const n of [0, 1, 7]) {
      const preview = homeEnvironment(time + n * 120, 175)
      const scene = year(time + n * 365 * 24)
      assert.equal(scene.season, preview.season)
      assert.equal(scene.plantSeed, preview.plantSeed)
    }
  }
})

test('reopening after six hours grows the same kitten, a full day brings the next year', t => {
  const saved = storage(t, 34)
  const cats = scene => dockCats({ ...scene, titleScreen: true })
  const summer = createWorldClock(true, 0, 0).at(0)
  const autumn = createWorldClock(true, 0, 6 * hour).at(0)
  assert.equal(autumn.season, 'autumn')
  assert.equal(autumn.plantSeed, summer.plantSeed)
  assert.ok(cats(autumn).find(c => c.id === 'blaze').size > cats(summer).find(c => c.id === 'blaze').size)
  const next = createWorldClock(true, 0, 24 * hour).at(0)
  close(saved().day, dayAtPreview(34) + 365)
  close(next.hour, summer.hour)
  assert.equal(next.season, summer.season)
  assert.notEqual(next.plantSeed, summer.plantSeed)
  assert.equal(saved().seed, 175)
})

test('the marked duckling grows, passes on the near side and stays in front across reopening', t => {
  storage(t, 4)
  const frame = time => ({ ...homeEnvironment(time, 175), titleScreen: true })
  const [spring, summer, turn, autumn] = [4, 29, 58.6, 60.9].map(time => {
    const scene = frame(time)
    assert.equal(scene.life, 'ducks')
    assert.equal(scene.boat, null)
    assert.equal(scene.shelter, 0)
    return duckFamily(scene)
  })
  assert.ok(spring.gap < summer.gap && summer.gap < -80)
  assert.ok(spring.growth < summer.growth && summer.growth < autumn.growth)
  assert.ok(turn.gap < 0 && turn.passing > .9)
  assert.ok(autumn.gap > 0 && autumn.passing === 0)
  const later = createWorldClock(true, 0, 12 * hour).at(0)
  assert.ok(duckFamily({ ...later, titleScreen: true }).gap > 0)
  const ducks = wildlife.find(item => item.id === 'ducks')
  const calm = { ...later, waterTemperature: 17, waterId: 'lake', weather: 'clear', windStrength: .1, rain: 0 }
  assert.ok(ducks.when(calm))
  assert.equal(ducks.when({ ...calm, seasonProgress: .6 }), false)
  assert.equal(ducks.when({ ...calm, waterTemperature: 10 }), false)
})

test('pagehide and visibility changes count each absence once, including the year boundary', t => {
  const saved = storage(t, 108)
  const world = createWorldClock(true, 3, 0)
  world.stop(5, 2000)
  world.stop(5, hour)
  assert.equal(world.resume(5, 6 * hour + 2000), true)
  assert.equal(world.resume(5, 7 * hour + 2000), false)
  assert.equal(world.at(5).season, 'spring')
  close(saved().day, dayAtPreview(110) + 365 / 4)
  const next = createWorldClock(true, 0, hour)
  assert.equal(next.at(0).plantSeed, world.at(5).plantSeed)
  close(saved().day, dayAtPreview(110) + 365 / 4)
})

test('daily viewing, background time and the return to preview use distinct rates', t => {
  const saved = storage(t, 20)
  const world = createWorldClock(false, 12, 0)
  world.stop(36, 24_000)
  close(saved().day, dayAtPreview(20) + 1)
  world.resume(36, 24_000 + 24 * hour)
  const scene = world.at(36)
  assert.deepEqual(scene, createYear(20, 175)(20 + 24 + 365 * 24))
  world.stop(36, 24_000 + 24 * hour)
  const menu = createWorldClock(true, 36, 24_000 + 24 * hour)
  assert.equal(menu.at(36).plantSeed, scene.plantSeed)
  menu.stop(156, 144_000 + 24 * hour)
  close(saved().day, dayAtPreview(20) + 1 + 2 * 365)
})

test('invalid data and denied storage still allow switching between landscape modes', t => {
  const saved = storage(t, 10)
  localStorage.setItem(STORAGE.world, 'broken')
  const first = createWorldClock(true, 0, 99)
  const seed = saved().seed
  const write = localStorage.setItem
  localStorage.setItem = () => { throw new Error('quota') }
  first.stop(12, 100)
  const scene = createWorldClock(false, 0, 100).at(0)
  assert.equal(scene.plantSeed, first.at(12).plantSeed)
  localStorage.setItem = write
  createWorldClock(true, 0, 100)
  assert.equal(saved().seed, seed)
})
