import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getTitle } from '../src/game/constants.js'

test('entry title is encouraging without changing any established score thresholds',()=>{
 assert.equal(getTitle(0),'初学小艺人')
 assert.equal(getTitle(399),'初学小艺人')
 for (const [score,title] of [[400,'巷口小能手'],[800,'松香老手'],[1400,'庙会艺人'],[2200,'甩蝉高手'],[3200,'庙会压轴'],[4200,'哇声一片·宗师']]) {
  assert.equal(getTitle(score),title)
 }
})
