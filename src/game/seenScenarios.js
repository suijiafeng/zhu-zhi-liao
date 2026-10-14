import { STORAGE } from './constants.js'
import { MODS } from './scenarios.js'
import { createIdStore } from './progressStorage.js'

// 记录本机曾经演出过的彩头场景 id，跨局累积
const seenStore = createIdStore(STORAGE.seenMods, MODS.map(mod => mod.id))
export const readSeenMods = () => new Set(seenStore.read())

export const addSeenMod = (id) => {
  const seen = readSeenMods()
  if (seen.has(id)) return seen
  seen.add(id)
  seenStore.save([...seen])
  return seen
}
