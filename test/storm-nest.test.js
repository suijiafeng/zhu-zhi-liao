import assert from 'node:assert/strict'
import test from 'node:test'
import { nestAt } from '../src/game/environment/nest.js'
import { daysPerYear, seasons } from '../src/game/environment/seasons.js'

function nest(after, { year = 18, seconds = after + 15, days = seconds / 24, duration = 10.6, ...scene } = {}) {
  const day = year * daysPerYear + 196.5
  return nestAt({
    worldSeed: 4, worldDay: day + days, season: 'summer', weather: 'clear',
    stormStory: { day, days, seconds, after, duration, date: day + days - after / 24 }, ...scene,
  })
}

test('风雨中巢沿渐损，天晴后先补泥再铺羽，修好后飞燕离场', () => {
  assert.equal(nest(-16).storm, null)
  const broken = nest(-10, { weather: 'storm' })
  assert.ok(nest(-14.3).chip > 0 && nest(-14.3).chip < broken.chip)
  assert.ok(broken.chip > 1)
  assert.equal(broken.storm.flight, 0)
  assert.equal(nest(6.5).storm.flight, 1)
  assert.equal(nest(6.5).storm.mud, 0)
  assert.equal(nest(7.5).storm.mud, 1)
  assert.equal(nest(7.5).storm.feather, 0)
  const repaired = nest(9, { duration: 9, days: 32 })
  assert.equal(repaired.chip, 0)
  assert.equal(repaired.storm.wet, 1)
  assert.equal(repaired.storm.feather, 1)
  assert.equal(repaired.storm.flight, 0)
})

test('只有风暴当年夏日的晴窗才飞出补巢', () => {
  assert.equal(nest(5, { stormStory: null }).storm, null)
  assert.equal(nest(5, { duration: 0 }).storm, null)
  for (const scene of [{ weather: 'thunderstorm' }, { rain: 1 }, { darkness: 1 }, { season: 'autumn' }]) {
    assert.equal(nest(5, scene).storm.flight, 0)
  }
})

test('隔冬回看泥痕已干，来春新泥覆盖，单燕年留下的补丁始终无羽', () => {
  const spring = daysPerYear + seasons.spring.start - 1 - 196.5
  const later = (days, year) => nest(days * 24 - 15, { days, season: 'spring', year })
  const winter = nest(4000, { season: 'winter' })
  assert.equal(winter.storm.wet, 0)
  assert.equal(winter.storm.feather, 1)
  assert.equal(later(spring).storm.mud, 1)
  const fading = later(spring + 30).storm
  assert.ok(fading.mud > 0 && fading.mud < 1)
  assert.equal(later(spring + 60).storm, null)

  const single = [1, 2, 3, 4, 5, 6].find(year => nest(10.6, { year }).single)
  assert.equal(nest(10.6, { year: single }).storm.mud, 1)
  assert.equal(nest(10.6, { year: single }).storm.feather, 0)
  assert.equal(later(spring, single).single, false)
  assert.equal(later(spring, single).storm.feather, 0)
})
