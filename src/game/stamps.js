import { ZODIAC_IDS } from './scenarios.js'
import { STORAGE } from './constants.js'
import { createIdStore } from './progressStorage.js'

export const STAMPS = [
  { id: 'first', seal: '初', name: '初登台', desc: '演完一场', test: () => true },
  { id: 'combo15', seal: '拍', name: '十五连拍', desc: '连续打出 15 拍', test: (r) => r.maxCombo >= 15 },
  { id: 'guard', seal: '静', name: '守盹人', desc: '一局里两次没吵醒老爷爷', test: (r) => r.stats.naps >= 2 },
  { id: 'duet', seal: '和', name: '对唱名家', desc: '完成一次完美对唱', test: (r) => r.stats.duets >= 1 },
  { id: 'cat', seal: '猫', name: '猫口脱险', desc: '吓退扑蝉的野猫', test: (r) => r.stats.cats >= 1 },
  { id: 'golden', seal: '蝉', name: '金蝉知己', desc: '接住金蝉', test: (r) => r.stats.golden >= 1 },
  { id: 'fever2', seal: '欢', name: '狂欢之王', desc: '一局触发两次狂欢', test: (r) => r.stats.feverN >= 2 },
  { id: 'fly', seal: '飞', name: '飞天一回', desc: '放飞一次竹知了', test: (r) => r.stats.flights >= 1 },
  { id: 'catch', seal: '接', name: '妙手接蝉', desc: '放飞后在金区接住竹蝉', test: (r) => r.stats.goldCatches >= 1 },
  {
    id: 'nosnap',
    seal: '惜',
    name: '惜线如金',
    desc: '单局拿到 800 分且全程不断线',
    test: (r) => r.score >= 800 && r.brokenN === 0,
  },
  { id: 'master', seal: '师', name: '哇声宗师', desc: '单局拿到 3800 分', test: (r) => r.score >= 3800 },
  {
    id: 'zodiac12',
    seal: '福',
    name: '十二生肖·集福',
    desc: '集齐十二个生肖场景',
    test: (_r, seen) => !!seen && ZODIAC_IDS.every((id) => seen.has(id)),
  },
]

const stampStore = createIdStore(STORAGE.stamps, STAMPS.map(s => s.id))
export const readStamps = stampStore.read
export const saveStamps = stampStore.save

export const awardStamps = (result, seenMods) => {
  const owned = readStamps()
  const earned = STAMPS.filter((s) => !owned.includes(s.id) && s.test(result, seenMods))
  const stampIds = [...owned, ...earned.map((s) => s.id)]
  if (earned.length) saveStamps(stampIds)
  return { newStamps: earned, stampIds }
}
