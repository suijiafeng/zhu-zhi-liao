import test from 'node:test'
import assert from 'node:assert/strict'
import { dockCats } from '../src/game/environment/cats.js'
import { homeEnvironment } from '../src/game/environment/home.js'
import { koiVisit, washPose } from '../src/game/environment/koiVisit.js'

test('水花先溅上岸，小橘猫缩爪再舔，幼猫藏起来，大猫才抹脸', () => {
  for (const lifeDuration of [4, 8, 11.25, 12]) {
    const poses = (id, age) => Array.from({ length: lifeDuration * 60 }, (_, i) => {
      const visit = koiVisit({ lifeDuration, yearIndex: 5 }, i / 60)
      return { ...visit, ...washPose(visit, { id, age }) }
    })
    const ginger = poses('ginger', 1)
    const recoil = ginger.findIndex(p => p.flinch > .9)
    assert.ok(recoil > 0 && ginger[recoil].hit > 0)
    assert.ok(ginger.findIndex(p => p.lick > .9) > recoil)
    const kitten = poses('blaze', .3)
    assert.equal(kitten[recoil].hide, 1)
    assert.ok(!kitten.some(p => p.rub))
    const adult = poses('blaze', 8)
    assert.ok(adult.filter(p => p.close === 1 && p.stroke > .9).length > 3)
    assert.ok(adult.every(p => !p.rub || p.hit > p.flight))
    assert.equal(adult.at(-1).lift, 0)
  }
})

test('同一只白额猫第二年等空了，举着干爪子探头，不会凭空抹脸', () => {
  const at = year => {
    const s = { ...homeEnvironment(300 * year + 36.8), titleScreen: true }
    const cat = dockCats(s).find(c => c.id === 'blaze')
    assert.equal(s.life, 'koi')
    assert.deepEqual(dockCats({ ...s, shelter: 1 }), [])
    return { key: cat.key, ...washPose(koiVisit(s, s.lifeAge), cat) }
  }
  const wet = at(13), dry = at(14)
  assert.equal(wet.key, dry.key)
  assert.ok(wet.rub > .95 && dry.lift === 1 && dry.lookDown > .8 && !dry.rub && !dry.close)
  assert.deepEqual(at(13), wet)
})
