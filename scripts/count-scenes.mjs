import { countScenes } from './scenes.mjs'
import { previewCount } from '../src/game/environment/preview.js'
import { homeEnvironment } from '../src/game/environment/home.js'

const { totals, missing } = countScenes()
console.log('对局风景按类别逐层加入并去重')
console.table(totals)
console.log('逐日观景覆盖的对局组合', Object.values(totals).at(-1) - missing.size)
if (missing.size) console.warn('未覆盖的组合示例', [...missing].slice(0, 3))

// 每组取能看出差别的时刻，只比较画面中的景物，忽略随机种子和动画帧。
const previews = new Set()
for (let i = 0; i < previewCount; i++) {
  const frames = [0, 5, 18.75, 38.75, 50, 65, 78.75, 98.75, 105].map(t => {
    const s = homeEnvironment(120 * i + t)
    return [s.weather, s.waterId, s.skyEvent, s.life, s.night && s.moonPhase].join('/')
  })
  previews.add(frames.join('|'))
}
console.log('首页两分钟快览编排', previews.size)
if (missing.size || previews.size !== previewCount) process.exitCode = 1
