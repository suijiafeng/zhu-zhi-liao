import test from 'node:test'
import assert from 'node:assert/strict'
import { createYear } from '../src/game/environment/year.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { dockCats } from '../src/game/environment/cats.js'
import { padGrowth, pondGrowth, reedGrowth } from '../src/game/environment/pond.js'
import { periods } from '../src/game/environment/time.js'
import { currents } from '../src/game/environment/water.js'
import { isSevereWeather } from '../src/game/environment/weather.js'
import { moonOptions, moonPhases } from '../src/game/environment/astronomy.js'
import { starVisibility } from '../src/game/draw/astronomy.js'
import { windField } from '../src/game/environment/wind.js'

test('365 days follow the seasons without changing the moon at midnight', () => {
  const year = createYear(0)
  const first = year(0)
  const phases = new Set()
  for (let i = 0; i < 365; i++) {
    const midnight = (i + 1) * 24 - first.hour
    const before = year(midnight - .001), after = year(midnight)
    const day = (first.dayOfYear + i) % 365 + 1
    assert.equal(after.dayOfYear, day)
    assert.equal(after.season, day < 60 || day >= 335 ? 'winter' : day < 152 ? 'spring' : day < 244 ? 'summer' : 'autumn')
    assert.equal(after.lunarPhase, before.lunarPhase)
    assert.deepEqual(after.moonOrbit, before.moonOrbit)
    phases.add(after.lunarPhase)
    if (day === 172) assert.ok(year(midnight + 6).solarHour > 6)
    if (day === 355) assert.ok(year(midnight + 6).solarHour < 6)
    if (day === 1) {
      for (const key of ['seasonProgress', 'snowCover', 'windDirection', 'temperature', 'cloudCover']) {
        assert.ok(Math.abs(before[key] - after[key]) < .01, key)
      }
    }
  }
  assert.deepEqual(phases, new Set(Object.keys(moonPhases)))
})

test('seasonal weather leaves snow and moisture behind, storms clear the water', () => {
  const year = createYear(0)
  const weather = new Set()
  let afterRain = false, snowLeft = false, bareWinter = false
  for (let t = 0; t < 365 * 24; t++) {
    const s = year(t)
    weather.add(s.weather)
    assert.ok(s.snowCover >= 0 && s.snowCover <= 1 && s.humidity >= 0 && s.humidity <= 1)
    if (s.snow) assert.ok(s.season === 'winter' && s.temperature <= 0)
    if (s.thunderstorm) assert.equal(s.season, 'summer')
    if (isSevereWeather(s.weather)) {
      assert.equal(s.shelter, 1)
      assert.equal(s.life, null)
      assert.equal(s.boat, null)
    }
    afterRain ||= s.afterRain && !s.rain
    snowLeft ||= !s.snow && s.snowCover > 0
    bareWinter ||= s.season === 'winter' && !s.snow && !s.snowCover
  }
  for (const id of ['clear', 'rain', 'thunderstorm', 'snow']) assert.ok(weather.has(id), id)
  assert.ok(afterRain && snowLeft && bareWinter)
})

test('evening and morning favor opposite crescents, moonlight and haze dim stars', () => {
  const phases = hour => moonOptions({ hour, night: true, cloudCover: .06 }, {})
  assert.ok(phases(19).includes('crescent') && !phases(19).includes('waningCrescent'))
  assert.ok(phases(5).includes('waningCrescent') && !phases(5).includes('crescent'))
  const clear = { darkness: 1, cloudCover: .06, sun: { night: true, visibility: 0, light: 0 } }
  const moonlit = starVisibility({ ...clear, sun: { night: true, visibility: 1, light: 1 } })
  assert.ok(moonlit > 0 && moonlit < starVisibility(clear))
  for (const change of [{ darkness: 0 }, { cloudCover: .95 }, { fog: 1 }]) {
    assert.equal(starVisibility({ ...clear, ...change }), 0)
  }
})

test('seeded wind blows both ways and a gust reinforces the prevailing direction', () => {
  const directions = new Set()
  for (let visualSeed = 1; visualSeed <= 16; visualSeed++) {
    const scene = Object.freeze({ w: 1000, visualSeed, windStrength: .25 })
    const speed = windField(scene, 2)(500)
    const gust = windField(scene, 2, 110)(500)
    assert.equal(speed, windField(scene, 2)(500))
    assert.ok(speed * gust > 0 && Math.abs(speed) < Math.abs(gust) && Math.abs(gust) <= 1)
    directions.add(Math.sign(speed))
  }
  assert.deepEqual(directions, new Set([-1, 1]))
})

test('the dock family shelters together, grows across winters and leaves the boards to a new family', () => {
  const cats = time => dockCats({ ...homeEnvironment(time), titleScreen: true })
  const cast = time => cats(time).map(cat => cat.id)
  assert.deepEqual(cast(0), ['ginger'])
  assert.deepEqual(cast(50), ['silver', 'ginger'])
  assert.deepEqual(cast(85), ['silver', 'ginger', 'blaze'])
  assert.deepEqual(cast(105), [])
  for (const time of [125, 195, 265, 300]) {
    assert.deepEqual(cast(time), cast(85))
    assert.equal(cats(time)[2].key, cats(85)[2].key)
    assert.ok(cats(time)[2].size > cats(85)[2].size)
  }
  assert.deepEqual(cast(12 * 300), ['ginger', 'blaze'])
  assert.deepEqual(cast(14 * 300), ['blaze'])
  assert.equal(cats(14 * 300)[0].round, 1)
  assert.deepEqual(cast(15 * 300), [])
  assert.deepEqual(cast(16 * 300 + 50), cast(0))
  assert.notEqual(cats(16 * 300 + 50)[0].key, cats(0)[0].key)
})

test('pond plants sprout separately and can disappear before winter', () => {
  const early = pondGrowth({ titleScreen: true, season: 'spring', seasonProgress: .25 })
  const late = pondGrowth({ titleScreen: true, season: 'autumn', seasonProgress: .98 })
  const pads = Array.from({ length: 13 }, (_, i) => padGrowth(early, i).emerge)
  assert.ok(Math.min(...pads) < Math.max(...pads))
  assert.ok(pads.every((_, i) => padGrowth(late, i).sink === 1))
  assert.equal(late.nearLotus.drop, 1)
  assert.equal(reedGrowth(late.age, .1, 1).size, 0)
  assert.ok(reedGrowth(late.age, 1, 1).size > 0)
})

test('each growing year has its own forecast, ten solar periods and all four currents', () => {
  const year = createYear(0, 371)
  const seasons = new Set()
  for (let i = 0; i < 3; i++) {
    const first = i * 365 * 24
    const skies = [], hours = new Set(), waters = new Set()
    for (let h = 0; h < 365 * 24; h++) {
      const s = year(first + h)
      skies.push(s.weather)
      hours.add(s.period)
      waters.add(s.waterId)
      assert.ok(s.current.speed > 0 && s.current.roughness > 0)
    }
    seasons.add(skies.join('/'))
    assert.deepEqual(hours, new Set(Object.keys(periods)))
    assert.deepEqual(waters, new Set(Object.keys(currents)))
    assert.notEqual(year(first).plantSeed, year(first + 365 * 24).plantSeed)
    assert.deepEqual(year(first + 35.5), createYear(0, 371)(first + 35.5))
  }
  assert.equal(seasons.size, 3)
})

test('entering the landscape carries the current family and plant seed into that year', () => {
  for (const time of [2, 48, 77, 101, 124, 368]) {
    const preview = homeEnvironment(time, 175)
    const scene = createYear(time, 175)(time)
    assert.equal(scene.plantSeed, preview.plantSeed)
    assert.equal(scene.season, preview.season)
    assert.ok(Math.abs(scene.seasonProgress - preview.seasonProgress) < .012)
  }
})
