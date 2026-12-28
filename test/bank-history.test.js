import assert from 'node:assert/strict'
import test from 'node:test'
import { bankYear, bridgeHistory, houseAging, peachHistory, villageHistory } from '../src/game/environment/bankHistory.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { daysPerYear, previewAtDay, seasons } from '../src/game/environment/seasons.js'
import { createYear } from '../src/game/environment/year.js'
import { villageLayers } from '../src/game/draw/villageLayer.js'

test('春初之前渐入的岸景和换年后是同一座桥，元旦不换年', () => {
  const year = createYear(287.5)
  for (const at of [homeEnvironment, year]) {
    const frames = t => villageLayers({ ...at(t), titleScreen: true })
    const winter = frames(287)
    const spring = frames(287.5)
    assert.ok(winter.some(f => f.season === 'winter' && f.yearIndex === 0))
    assert.ok(winter.some(f => f.season === 'spring' && f.yearIndex === 1))
    assert.ok(Math.abs(winter.reduce((n, f) => n + f.alpha, 0) - 1) < 1e-8)
    assert.ok(spring.every(f => f.season === 'spring' && f.yearIndex === 1))
  }
  assert.equal(year(287.5 - 59 * 24).yearIndex, 0)
  assert.equal(bankYear({ ...homeEnvironment(0), titleScreen: false }, 'spring'), undefined)
})

test('修桥只换一处石料，旧缝保留，跨年直接查到补石和青苔', () => {
  for (const seed of [0, 8173, 4294967295]) {
    const repaired = new Set()
    for (let year = 1; year < 60; year++) {
      const before = bridgeHistory(seed, year - 1)
      const now = bridgeHistory(seed, year)
      assert.ok(now.filter(stone => stone.fresh === 1).length <= 1)
      for (const [index, stone] of now.entries()) {
        assert.equal(stone.pattern, before[index].pattern)
        if (stone.fresh === 1) {
          repaired.add(index)
          assert.equal(stone.moss, 0)
        } else {
          assert.ok(stone.fresh <= before[index].fresh)
          assert.ok(stone.moss >= before[index].moss)
        }
      }
    }
    assert.equal(repaired.size, 4)
    const time = 300 * 100000 + 20
    const quick = homeEnvironment(time, seed)
    const slow = createYear(time, seed)(time)
    assert.deepEqual(bridgeHistory(seed, quick.yearIndex), bridgeHistory(seed, slow.yearIndex))
  }
})

const branches = scene => villageLayers({ ...scene, titleScreen: true }).map(f => f.peach)

test('只有快览与逐日同一时刻的强暴风雨或雷暴才折枝，雨前枝条仍在', () => {
  const types = new Set()
  for (const seed of [4, 27, 719, 819]) {
    const day = Array.from({ length: 30 }, (_, year) => peachHistory(seed, year).stormDay).find(d => d != null)
    assert.ok(day != null)
    const time = previewAtDay(day)
    const quick = t => homeEnvironment(t, seed)
    const slow = createYear(time, seed)
    assert.equal(quick(time).weather, slow(time).weather)
    assert.ok(Math.abs(slow(time).windDirection) >= .7)
    types.add(quick(time).weather)
    for (const at of [quick, slow]) {
      const storm = at(time)
      assert.equal(storm.season, 'summer')
      assert.ok(Math.abs(storm.worldDay - day) < 1e-8)
      assert.ok(storm.rain > .95 && storm.windStrength > .85)
      assert.ok(branches(at(time - .1)).every(p => p.shoot === 1 && p.scar === 0))
      assert.ok(branches(at(time + .1)).every(p => !p.shoot && p.scar === 1))
    }
  }
  assert.deepEqual(types, new Set(['storm', 'thunderstorm']))
})

test('错过夏日风暴，秋冬仍是断口，来春才长嫩芽；跨年后主干继续长粗', () => {
  const seed = 4
  const year = 18
  const at = offset => homeEnvironment(previewAtDay(year * daysPerYear + offset), seed)
  assert.ok(peachHistory(seed, year).stormDay != null)
  // 直接打开秋景或下一年的一月，枝条都不会因为日历翻年而复原。
  for (const day of [seasons.autumn.start + 10, daysPerYear + 15]) {
    assert.ok(branches(at(day)).every(p => p.scar === 1 && !p.shoot && !p.sprouting))
  }
  const boundary = daysPerYear + seasons.spring.start - 1
  const winter = at(boundary - 1)
  const layers = villageLayers({ ...winter, titleScreen: true })
  assert.ok(layers.some(f => f.season === 'winter' && !f.peach.shoot))
  assert.ok(layers.some(f => f.season === 'spring' && f.peach.sprouting))
  const bud = branches(at(boundary + 1))[0]
  assert.ok(bud.sprouting && bud.shoot > 0 && bud.shoot < 1 && bud.scar > 0)
  assert.ok(peachHistory(seed, year + 3).shoot > bud.shoot)
  assert.equal(peachHistory(seed, year + 9).shoot, 1)
  assert.ok(peachHistory(seed, 60).trunk > bud.trunk && bud.trunk > peachHistory(seed, 0).trunk)
  assert.ok(peachHistory(seed, 100000).trunk <= 39)
})

test('老枝也能安然度过一轮夏天，不能因树龄到了就折断', () => {
  for (let year = 0; year < 30; year++) {
    const tree = peachHistory(2, year, year * daysPerYear + seasons.autumn.start)
    assert.equal(tree.stormDay, null)
    assert.equal(tree.scar, 0)
    assert.equal(tree.shoot, 1)
  }
})

test('二十年一代人之内，两岸每户屋宇与整座村庄皆有可见演变与翻修', () => {
  for (const seed of [0, 42, 8173, 4294967295]) {
    for (const side of [1, -1]) {
      for (let index = 0; index < 8; index++) {
        const span = Array.from({ length: 20 }, (_, y) => houseAging(seed, y, side, index))
        assert.ok(span.some(s => s.scaffold), `seed=${seed} side=${side} index=${index} 应在20年内经历搭架修缮`)
        assert.ok(span.some(s => s.fresh === 1), `seed=${seed} side=${side} index=${index} 应在20年内焕新`)
        assert.ok(new Set(span.map(s => s.era)).size >= 2, '20年内应有跨代风格更替')
        assert.ok(new Set(span.map(s => s.midShift)).size >= 2, '20年内应有生活细节变化')
      }
    }
    const villageSpan = Array.from({ length: 20 }, (_, y) => villageHistory(seed, y))
    assert.ok(villageSpan.some(v => v.pagoda.scaffold), '远塔应在20年内有一次修缮')
    assert.ok(villageSpan.some(v => v.pagoda.fresh === 1), '远塔应在20年内焕新')
    assert.ok(villageSpan.some(v => v.festive) && villageSpan.some(v => v.prosperity < .3), '村落20年内应有兴旺与沉静起伏')
    assert.ok(new Set(villageSpan.map(v => v.mooredBoat ? `${v.mooredBoat.side}:${v.mooredBoat.pos}` : 'none')).size >= 2, '远岸泊舟应随年份流动')
    for (let seg = 0; seg < 6; seg++) {
      const stones = villageSpan.map(v => v.bankStone(1, seg))
      assert.ok(stones.some(s => s.fresh === 1) && stones.some(s => s.moss > .4), '驳岸石段20年内应有生苔与补石')
    }
    const treeSpan = villageSpan.map(v => v.thicketGrowth(1, 0))
    assert.ok(Math.max(...treeSpan) - Math.min(...treeSpan) > .25, '屋后林木20年内应有明显消长')
  }
})
