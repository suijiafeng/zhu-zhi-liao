import { boatPass } from '../../environment/boatPass.js'
import { duckFamily } from '../../environment/ducks.js'
import { ease } from '../../environment/time.js'
import { isSevereWeather } from '../../environment/weather.js'
import { lerp } from '../ink.js'
import { depthScale, pondScale, waterDepth } from '../perspective.js'
import { swallowHome } from '../swallowNest.js'

// 队尾经过河心时掉下一根绒羽。燕子贴水衔起的那一帧，羽毛交给燕子画。
const drop = .42
export const featherPickup = 6.5 / 10.6
const releaseX = .43

function featherAt(s, p) {
  if (p < drop) return
  const nest = s.eaves && swallowHome(s)
  const taken = nest && !s.nest?.single
  if (taken && p >= featherPickup) return
  const u = ease((p - drop) / (featherPickup - drop))
  const drift = ease((p - featherPickup) / (1 - featherPickup))
  const bank = Math.max(.35 * s.w, (nest?.x ?? 0) + s.w * .075)
  const x = lerp(releaseX * s.w, bank, u) - drift * .12 * s.w
  const y = s.shore + s.dock.water * (lerp(.21, .028, u) + .04 * drift)
  const scale = 1.1 * depthScale(s, waterDepth(s, y))
  return { x, y, scale, alpha: ease((1 - p) / .12), lift: 13 * (1 - u) + 14 * Math.sin(Math.PI * u) }
}

export function stormDucks(s) {
  const story = s.stormStory
  if (!story || !s.titleScreen || isSevereWeather(s.weather)) return
  if (s.life === 'ducks' && (s.lifeAlpha ?? 1) > 0) return
  const hiding = story.before < 0
  const p = hiding ? 1 + story.before / 8 : story.after / story.duration
  if (!(p >= 0 && p < 1)) return
  const feather = hiding ? null : featherAt(s, p)
  if (!hiding && p >= featherPickup) return feather && { group: [], hiding, feather }

  // 按这一代的队形过湾。初夏栗顶还在追赶黄绒，长大以后才由它带队。
  const { members } = duckFamily({ ...s, lifeProgress: 0 })
  if (!members) return
  const order = [0, 1, 2]
  if (members[2].offset > 0) order.sort((a, b) => members[b].offset - members[a].offset)
  const { w, shore, dock } = s
  const unit = 1.16 * depthScale(s, waterDepth(s, shore + dock.water * .21))
  const scale = pondScale(s)
  const reeds = w - 44 * scale
  const wait = hiding ? ease((p - .2) / .14) * ease((.61 - p) / .16) : 0
  // 入苇前领游者放缓、回头，等队尾跟上。雨后从同一丛芦苇里依次游出。
  const advance = .32 * p + .21 * ease(p / .32) + .47 * ease((p - .49) / .51)
  const tail = hiding ? lerp(.3 * w, reeds, advance) - 54 * unit * wait
    : lerp(reeds + 160 * unit, releaseX * w - 24 * unit, p / drop)
  const gap = (80 + 27 * wait) * unit
  // 夏渡刚从桥前驶过时，躲雨的队伍从船后跟进。桨最远伸到船心后 144，再留出一只鸭头。
  const boat = hiding && s.duckCrossing && s.boat ? boatPass(s) : null
  const rear = boat ? Math.min(tail, boat.x - 175 * boat.maxScale - 2 * gap) : tail
  const group = order.map((index, i) => {
    const x = rear + (hiding ? 1 : -1) * (2 - i) * gap
    const turn = ease((x - .74 * w) / (reeds - .74 * w))
    const y = shore + dock.water * lerp(.17 + .02 * i, .91, turn)
    const alpha = ease((reeds - x) / (75 * scale)) * ease((x / w - .22) / .1)
    return { member: members[index], index, x, y, depth: waterDepth(s, y), look: i ? 0 : wait,
      alpha: hiding ? alpha * ease(p / .11) : alpha }
  })
  return { group, hiding, feather }
}
