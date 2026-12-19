import { ease } from './time.js'
import { homeGrip } from '../grip.js'
import { seedFor } from './random.js'
import { fishingSpot } from './fishing.js'

// 先让鸭群游到河心，再让乌篷船从画外驶入。船到半程时，最后一只鸭子已进桥洞。
export function duckPassage(start, end) {
  const lead = (end - start) / 4
  return { start: start + lead, end, duckEnd: end - 1.5 * lead }
}

// 匀加速一段距离，再保持速度。收桨后船仍随水漂，起桨时从原处逐渐加速。
function glide(t, half) {
  if (t <= -half) return 0
  if (t >= half) return t
  return (t + half) ** 2 / (4 * half)
}

const duckDistance = p => 1.1 * p - glide(p - .27, .09) + 1.4 * glide(p - .55, .1)
const sternReach = 215

export const yearsAfloat = (yearIndex, worldSeed) => yearIndex + seedFor(worldSeed, 7) % 16

// 船每隔几年换一块板，船夫四十年交一次桨。两者独立记年，换人时旧船不翻新。
export function ferryAt({ titleScreen, yearIndex, worldSeed, boat, stormStory }) {
  if (!titleScreen || yearIndex == null) return
  const years = yearsAfloat(yearIndex, worldSeed)
  const lastRepair = Math.floor((yearIndex + 2) / 7)
  return {
    successor: Math.floor(years / 40) % 2 === 1,
    grey: ease((years % 40 - 19) / 19),
    plank: seedFor(worldSeed, lastRepair) % 3,
    faded: ease((yearIndex + 2) % 7 / 6),
    bow: boat && stormStory ? stormMark(stormStory) : null,
  }
}

// 船头这道擦伤独立于船腹的例行换板。停渡那天修好，之后换船夫也不重置木色。
function stormMark({ seconds, after, duration, weathered, remaining }) {
  const alpha = ease(seconds / 1.2) * remaining
  if (!alpha || !duration) return null
  return { repaired: after >= duration, weathered, alpha }
}

// 只有整趟船都遇得上岸边这家人，才走稍远离岸边的弧线。孩子能一边起身一边招手。
function twoWaves({ fishing, yearIndex, worldSeed, season, boatAge, boatDuration, duckCrossing }) {
  if (!fishing || !boatDuration) return false
  // 第五年至第二十一年相隔十六年。两家各自换代，接桨的人未必见过当年的孩子。
  const familiar = fishing.year === 20 && season === 'spring' && yearsAfloat(yearIndex, worldSeed) % 40 >= 16
  if (!fishing.child && !familiar) return false
  const duration = fishing.age + fishing.left
  const start = fishing.age - boatAge
  return start >= -1e-6 && start + boatDuration <= duration + 1e-6 &&
    start + (duckCrossing ? .615 : .33) * boatDuration >= .23 * duration &&
    start + (duckCrossing ? .885 : .87) * boatDuration <= (fishing.child ? .9 : .81) * duration
}

function secondGreeting(scene, { scale, bow, span, lead, bank, ferryX, ferryY, wait }) {
  const { w, shore, boatProgress, fishing, duckCrossing } = scene
  // 夏天前半程仍照常让鸭，队尾离开后再接上问候。第一个转弯处两条航线平滑相接。
  const p = duckCrossing ? (boatProgress - .45) * 2 : boatProgress
  const blend = duckCrossing ? ease(p / .18) : 1
  const from = duckCrossing ? duckDistance(.45) * span - bow : -bow
  // 转到河心时船、人和尾浪一同放大。为斗笠和举起的手留出岸边的空隙，
  // 近处用放大后的船长确定回头和离场位置，进湾和让鸭仍走原航线。
  const nearScale = Math.min(1.32, w / 720)
  const approach = ease((p - .26) / .31)
  const first = bank - lead
  const nearHand = bank < .8 * w
  const second = bank + (nearHand ? 92 * nearScale : .088 * w + 52 * nearScale)
  const arrive = (first - from) / .4
  const pass = (second - first) / .29
  const drift = 24 * scale / .17
  const leave = (w + sternReach * nearScale - second - 24 * scale) / (duckCrossing ? .24 : .14)
  const x = from + arrive * p + (pass - arrive) * glide(p - .4, .07) +
    (drift - pass) * glide(p - .69, .05) + (leave - drift) * glide(p - .86, .045)
  const y = shore + 20 * scale + (76 * nearScale - 20 * scale) * approach
  const motion = (from, to, rise = .038) => ease((p - from) / rise) * ease((to - p) / rise)
  const turn = motion(.646, .91, .055)
  return {
    x: ferryX + (x - ferryX) * blend, y: ferryY + (y - ferryY) * blend,
    maxScale: scale + (nearScale - scale) * approach, turn,
    rest: Math.max(wait, motion(.288, .49), turn),
    greeting: Math.max(motion(.33, .462), motion(.723, .87)),
    reply: motion(.362, .501),
    // 孩子先捏空，再举高手。年轻人先摘帽，隔了十六年又捏了同样的一下。
    lap: motion(.337, .891, .064),
    pinch: fishing.child ? motion(.417, .557) : motion(.63, .78),
    raise: fishing.child ? motion(.57, .86, .062) : 0,
    hat: fishing.child ? 0 : motion(.512, .9, .097),
    hold: fishing.child ? 0 : motion(.473, .654) + motion(.76, .938),
  }
}

// 船夫和岸上的老人看同一条航线。转屏或从途中进入时，按船与钓位的距离接上动作。
export function boatPass(scene, t = 0) {
  const { w, h, shore, boatProgress: p, boatAge: age = t, fishing } = scene
  const maxScale = Math.min(1.08, w / 990, (h - shore) / 218)
  const stern = sternReach * maxScale
  const lane = x => shore + (h - shore) * (.054 + .038 * Math.sin(Math.PI * x / w))
  if (p == null) {
    // 对局开场就在木桩旁。整条尾波离开画面后才从上游再出现。
    const distance = Math.min(w * .036, 59) * (age - .09 * Math.sin(age * 2 * Math.PI / 2.6))
    const x = (w * .32 + stern + distance) % (w + 2 * stern) - stern
    return { x, y: lane(x), maxScale, rest: 0, greeting: 0, reply: 0 }
  }

  // 快览和逐日观景从画外驶入。靠近右岸时放慢，驶过钓位后恢复船速。
  const bow = 136 * maxScale
  const span = w + bow + stern
  const passage = scene.duckCrossing
  const distance = passage ? duckDistance(p) : p + .11 * (p - ease((p - .45) / .32))
  const x = distance * span - bow
  const wait = passage ? ease((p - .15) / .14) * ease((.55 - p) / .1) : 0
  const seated = scene.boat && Number.isFinite(fishing?.x) ? (fishing.seated ?? 0) * (scene.boatAlpha ?? 1) : 0
  const twice = scene.boat && twoWaves(scene)
  const bank = twice ? fishingSpot(scene) : fishing?.x
  // 船篷尚未挡到视线时先收桨、再挥手。老人稍后答礼，船夫先放下手。
  let lead = Math.max(w * .115, 179 * maxScale)
  if ((twice || seated) && scene.quiet) {
    const grip = homeGrip(w, h)
    const shaft = grip.x + grip.dx * (shore - 40 * maxScale - grip.y) / grip.dy
    lead = Math.max(lead, bank - shaft + .044 * w)
  }
  if (twice) return secondGreeting(scene, { scale: maxScale, bow, span, lead, bank, ferryX: x, ferryY: lane(x), wait })
  // 让鸭后从桥前转向河心。按固定钓位留出斗笠的高度，钓客起身或离开不改变航线。
  const bend = scene.titleScreen && scene.quiet && scene.fishingWindow
    ? ease((x - .48 * w) / (fishingSpot(scene) - .43 * w)) : 0
  const scale = maxScale * (1 + .08 * bend)
  const y = lane(x)
  const u = seated ? (x + lead - fishing.x) / span : 1
  const gesture = (start, end) => seated * ease((u - start) / .023) * ease((end - u) / .023)
  return {
    x, y: y + bend * Math.max(0, shore + 76 * scale - y), maxScale: scale,
    rest: Math.max(wait, gesture(-.064, .066)),
    greeting: gesture(-.04, .043),
    reply: gesture(-.012, .07),
  }
}
