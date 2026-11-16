import { ease } from './time.js'
import { homeGrip } from '../grip.js'
import { seedFor } from './random.js'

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

// 船每隔几年换一块板，船夫四十年交一次桨。两者独立记年，换人时旧船不翻新。
export function ferryAt({ titleScreen, yearIndex, worldSeed }) {
  if (!titleScreen || yearIndex == null) return
  const years = yearIndex + seedFor(worldSeed, 7) % 16
  const lastRepair = Math.floor((yearIndex + 2) / 7)
  return {
    successor: Math.floor(years / 40) % 2 === 1,
    grey: ease((years % 40 - 19) / 19),
    plank: seedFor(worldSeed, lastRepair) % 3,
    faded: ease((yearIndex + 2) % 7 / 6),
  }
}

// 船夫和岸上的老人看同一条航线。转屏或从途中进入时，按船与钓位的距离接上动作。
export function boatPass(scene, t = 0) {
  const { w, h, shore, boatProgress: p, boatAge: age = t, fishing } = scene
  const maxScale = Math.min(1.08, w / 990, (h - shore) / 218)
  const stern = 215 * maxScale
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
  const distance = passage
    ? 1.1 * p - glide(p - .27, .09) + 1.4 * glide(p - .55, .1)
    : p + .11 * (p - ease((p - .45) / .32))
  const x = distance * span - bow
  const wait = passage ? ease((p - .15) / .14) * ease((.55 - p) / .1) : 0
  const seated = scene.boat && Number.isFinite(fishing?.x) ? (fishing.seated ?? 0) * (scene.boatAlpha ?? 1) : 0
  // 船篷尚未挡到视线时先收桨、再挥手。老人稍后答礼，船夫先放下手。
  let lead = Math.max(w * .115, 179 * maxScale)
  if (seated && scene.quiet) {
    const grip = homeGrip(w, h)
    const shaft = grip.x + grip.dx * (shore - 40 * maxScale - grip.y) / grip.dy
    lead = Math.max(lead, fishing.x - shaft + .044 * w)
  }
  const u = seated ? (x + lead - fishing.x) / span : 1
  const gesture = (start, end) => seated * ease((u - start) / .023) * ease((end - u) / .023)
  return {
    x, y: lane(x), maxScale,
    rest: Math.max(wait, gesture(-.064, .066)),
    greeting: gesture(-.04, .043),
    reply: gesture(-.012, .07),
  }
}
