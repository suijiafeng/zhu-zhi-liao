import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareFisher } from '../src/game/draw/bankAngler.js'
import { boatPass } from '../src/game/environment/boatPass.js'
import { fishingAt, riverFamily } from '../src/game/environment/fishing.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { previewSeconds, previewYear } from '../src/game/environment/seasons.js'
import { periods } from '../src/game/environment/time.js'
import { dailyVisits } from '../src/game/environment/visits.js'
import { weatherAt } from '../src/game/environment/weather.js'
import { wildlife } from '../src/game/environment/wildlife.js'

const bank = { titleScreen: true, quiet: true, w: 1778, h: 1000, shore: 761 }
const spring = year => ({ ...bank, ...homeEnvironment(year * previewYear) })

test('钓者先走到岸边坐下，放篓抛线，离开前收竿', () => {
  const scene = spring(0)
  const { start, end } = scene.fishingWindow
  const at = p => ({ ...scene, seasonProgress: (start + (end - start) * p) / 24 })
  const arriving = prepareFisher(at(.04)), waiting = prepareFisher(at(.5)), leaving = prepareFisher(at(.96))
  assert.ok(arriving.walk > 0 && !arriving.leaving && !arriving.cast && !arriving.seated)
  assert.ok(arriving.x > waiting.x && waiting.x < leaving.x)
  assert.ok(waiting.seated === 1 && waiting.basket === 1 && waiting.cast === 1)
  assert.ok(waiting.tipX < waiting.gripX && waiting.tipY < waiting.gripY)
  assert.ok(leaving.leaving && !leaving.cast && !leaving.basket)
  assert.equal(fishingAt(at(1)), null)
  assert.equal(fishingAt({ ...at(.5), titleScreen: false }), null)
})

test('小鱼咬钩时抬竿，船和鸭子经过时主动收线让路', () => {
  const scene = spring(0)
  const { start, end } = scene.fishingWindow
  scene.seasonProgress = (start + .38 * (end - start)) / 24
  const bite = Array.from({ length: 32 }, (_, worldSeed) => ({ ...scene, worldSeed }))
    .find(s => fishingAt(s)?.catch === 1)
  assert.ok(bite)
  assert.equal(prepareFisher(bite).lift, 1)
  for (const passing of [{ boat: 'sampan', boatProgress: .7 }, { life: 'ducks', lifeProgress: .8 }]) {
    const pose = fishingAt({ ...bite, ...passing })
    assert.equal(pose.lift, 1)
    assert.equal(pose.catch, 0)
  }
})

test('春日渡船在横竖屏都从画外驶过，船夫先收桨招手，岸上随后答礼', () => {
  for (const view of [bank, { ...bank, w: 850, h: 1840, shore: 1489 }]) {
    const pass = []
    for (let t = 0; t < previewSeconds; t += .125) {
      const scene = { ...view, ...homeEnvironment(t) }
      if (!scene.boat || scene.season !== 'spring') continue
      scene.fishing = prepareFisher(scene)
      const pose = boatPass(scene, t)
      if (pose.greeting || pose.reply) {
        assert.equal(scene.boatAlpha, 1)
        assert.equal(scene.fishing.seated, 1)
        assert.equal(boatPass({ ...scene, fishing: null }).greeting, 0)
        assert.equal(boatPass({ ...scene, boat: null }).reply, 0)
      }
      if (pass.length) assert.ok(pose.x > pass.at(-1).x)
      pass.push(pose)
    }
    assert.ok(pass[0].x < 0 && pass.at(-1).x > view.w)
    const first = key => pass.findIndex(p => p[key] === 1)
    assert.ok(first('rest') >= 0 && first('rest') < first('greeting') && first('greeting') < first('reply'))
    assert.ok(pass.some(p => p.greeting === 1 && p.reply === 1))
  }
})

test('孩子随老人来过，空岸四年后独自回来，后来也会白头', () => {
  assert.ok(fishingAt(spring(0)).elder)
  assert.ok(riverFamily(3).elder && riverFamily(3).child)
  assert.ok(riverFamily(15).slow > riverFamily(3).slow)
  for (let year = 16; year < 20; year++) assert.equal(fishingAt(spring(year)), null)
  const grown = fishingAt(spring(20))
  assert.ok(!grown.elder && !grown.child && !grown.grey)
  assert.equal(riverFamily(59).grey, 1)
  assert.deepEqual(riverFamily(60020), riverFamily(20))
})

// 在清晨选中来客，正午才抽到渡船，检查全天排期是否考虑仍在水面的来客。
function dayWith(id, storm = false) {
  const visitor = wildlife.find(item => item.id === id)
  const slots = Object.entries(periods).map(([period, { hour }]) => ({
    local: {
      season: 'summer', hour, waterId: 'lake', waterTemperature: 26, temperature: 28,
      ...weatherAt(storm && period === 'dusk' ? 'thunderstorm' : 'clear'),
    },
    picked: { life: period === 'early' ? visitor : {}, boat: { id: period === 'noon' ? 'sampan' : null } },
  }))
  const visits = dailyVisits(slots)
  return (solarHour, shelter = 0) => visits({ solarHour }, { shelter })
}

test('鸭群整日停留，跨时段不重置游程，渡船让出水道', () => {
  const at = dayWith('ducks')
  for (const hour of [7, 8.6, 11, 13.25, 15.7, 17]) {
    const s = at(hour)
    assert.equal(s.life, 'ducks')
    assert.equal(s.lifeAge, hour - 6)
    assert.equal(s.lifeDuration, 12)
    assert.equal(s.boat, null)
  }
  assert.equal(at(18).life, null)
})

test('雷暴前留出撤离时间，突遇强降水时岸上和水面一起避雨', () => {
  const at = dayWith('sparrow', true)
  const noon = at(12)
  assert.ok(noon.life === 'sparrow' && noon.boat === 'sampan')
  assert.ok(noon.fishingWindow.end < 15.7)
  const scene = { ...bank, ...noon, season: 'summer', solarHour: 12, yearIndex: 20, dayIndex: 7450, shelter: 0 }
  assert.ok(fishingAt(scene).seated)
  assert.equal(fishingAt({ ...scene, shelter: 1 }), null)
  for (const s of [at(15.6), at(12, 1)]) {
    assert.equal(s.life, null)
    assert.equal(s.boat, null)
  }
})
