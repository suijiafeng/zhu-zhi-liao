import assert from 'node:assert/strict'
import test from 'node:test'
import { homeEnvironment } from '../src/game/environment/home.js'
import { peachStorm } from '../src/game/environment/peachStorm.js'
import { daysPerYear, previewAtDay } from '../src/game/environment/seasons.js'
import { prepareStormStory } from '../src/game/environment/stormStory.js'
import { createYear } from '../src/game/environment/year.js'
import { branchPose } from '../src/game/draw/branchRest.js'
import { prepareFisher } from '../src/game/draw/bankAngler.js'

function watch(scene) {
  const view = { ...scene, titleScreen: true }
  prepareStormStory(view)
  return view
}

test('折枝日同源，船夫上岸和燕子补巢留在一段完整的晴窗里', () => {
  for (const [seed, year] of [[4, 18], [27, 18], [719, 23], [819, 18]]) {
    const day = peachStorm(seed, year)
    const t = previewAtDay(day)
    const daily = createYear(t, seed)
    for (const at of [daily, n => homeEnvironment(n, seed)]) {
      const storm = watch(at(t))
      assert.equal(storm.stormStory.day, day)
      assert.ok(storm.rain > .95 && Math.abs(storm.stormStory.seconds) < 1e-7)
      const { after, duration } = storm.stormStory
      assert.ok(after < -3 && duration >= 8)
      for (let i = 0; i <= 32; i++) {
        const s = watch(at(t - after + duration * i / 32))
        assert.ok(Math.abs(s.stormStory.after - duration * i / 32) < 1e-7)
        assert.ok(!s.shelter && s.rain < .01 && s.darkness < .5 && !s.boat && !s.fishingWindow)
      }
    }
  }
})

test('仅折枝的夏末多一次晨昏，天光接续到秋初，离线跨年仍记得旧枝', () => {
  const seed = 4, day = peachStorm(seed, 18), t = previewAtDay(day)
  let last = watch(homeEnvironment(t, seed))
  for (let i = 1; i <= 48 * 30; i++) {
    const s = watch(homeEnvironment(t + i / 30, seed))
    assert.ok(Math.abs(s.darkness - last.darkness) < .065)
    last = s
  }
  const later = previewAtDay(day + 2 * daysPerYear)
  const fork = watch(homeEnvironment(later, seed)).stormStory
  assert.ok(fork.weathered > 0 && fork.remaining === 1 && fork.day === day)
  assert.equal(watch(createYear(later, seed)(later)).stormStory.day, day)
  assert.equal(watch(homeEnvironment(0, seed)).stormStory, null)
  const game = { ...homeEnvironment(t, seed), titleScreen: false }
  prepareStormStory(game)
  assert.equal(game.stormStory, null)
})


test('船夫手掌握住同一截桃枝，重逢那年枝叉正好托住鱼竿，提竿后叉口留在原处', () => {
  const seed = 4, t = previewAtDay(peachStorm(seed, 18))
  for (const [w, h] of [[850, 1840], [1667, 1000]]) {
    const at = time => watch({ ...homeEnvironment(time, seed), w, h, shore: h * .77, quiet: true })
    const { after, duration } = at(t).stormStory
    const carrying = branchPose(at(t - after + duration * .4))
    assert.ok(carrying.visible > .99 && carrying.pick === 1 && carrying.set === 0)
    assert.ok(Math.abs(carrying.handX - carrying.stem) < 4)
    const planted = branchPose(at(t - after + duration * .75))
    const spring = at(6007)
    const rod = prepareFisher(spring)
    const rest = branchPose(spring)
    assert.ok(rod?.cast > .99 && !rod.lift)
    assert.equal(planted.stem, rest.stem)
    assert.equal(rest.spot, rod.x)
    const u = (rest.stem - 2 - rod.gripX - 3) / (rod.tipX - rod.gripX - 3)
    const y = (rod.gripY + 3) * (1 - u) ** 2 + ((rod.gripY + rod.tipY) - 8) * u * (1 - u) + rod.tipY * u ** 2
    assert.ok(u > 0 && u < .5 && Math.abs(y + 18) < 2)
    assert.equal(branchPose(at(6033)).stem, planted.stem)
  }
})
