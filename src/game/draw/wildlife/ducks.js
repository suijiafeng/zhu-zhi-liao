import { duckFamily } from '../../environment/ducks.js'
import { ease } from '../../environment/time.js'
import { mixColor } from '../color.js'
import { tau, eye, fill, lerp, line, oval } from '../ink.js'
import { airFade, depthScale, waterDepth } from '../perspective.js'

function duck(c, growth, marked, beat, alert, look = 0, yellow = false) {
  const feathers = mixColor('#ffe573', marked ? '#fff1c9' : '#fffbed', growth)
  const outline = mixColor('#995322', marked ? '#85482b' : '#547483', growth)
  const wing = marked ? '#b96a32' : mixColor('#ffbe36', yellow ? '#e3c483' : '#c1dfe0', growth)
  const head = lerp(15, 12, growth)
  const lift = lerp(23, 31, growth) + 2 * Math.sin(beat) + 5 * alert
  const reach = 16 + Math.cos(beat) * 2 - 19 * look
  // 水线不动，换羽时脖子伸长，翅膀随划水轻轻起伏。
  c.beginPath()
  c.moveTo(-33, -17)
  c.bezierCurveTo(-18, -12, -9, -24, 1, -19)
  c.quadraticCurveTo(10, -17, reach - 8, -lift)
  c.lineTo(reach + 8, -lift)
  c.bezierCurveTo(22, -19, 33, -8, 15, 0)
  c.quadraticCurveTo(-21, 6, -33, -17)
  fill(c, feathers, outline, 1.6)
  oval(c, -6, -9 + Math.sin(beat), 16, 7, wing, .14)
  line(c, '#fffbe0', 2, -19, -13, -10, -10, -4, -10)
  c.translate(reach, -lift)
  c.rotate(.1 * Math.sin(beat) - .15 * alert)
  oval(c, 0, 0, head, head * .96, feathers, 0, outline)
  if (marked) {
    // 绒毛褪去，头顶的栗色和翅膀上的白纹仍在。
    c.beginPath()
    c.ellipse(0, 0, head, head * .96, 0, Math.PI, 1.88 * Math.PI)
    c.quadraticCurveTo(0, -head * .62, -head, 0)
    fill(c, '#844027')
  }
  c.beginPath()
  // 脖子先弯，嘴和眼睛再从正面转向身后。
  const facing = 1 - 2 * ease((look - .15) / .7)
  const bill = head * facing
  const front = 5 * (1 - Math.abs(facing))
  c.moveTo(bill - 3 * facing - front, 1)
  c.quadraticCurveTo(bill + 3 * facing, 4, bill + 11 * facing + front, 3)
  c.quadraticCurveTo(bill + 8 * facing, 10, bill - 4 * facing - front, 7)
  fill(c, '#ff9028', '#a44921')
  oval(c, 0, 5, 3.8, 1.9, '#ffa373')
  const radius = lerp(3.4, 2.65, growth)
  if (facing > -.5) eye(c, 4, -2, radius * ease(1 + 2 * facing))
  if (facing < .5) eye(c, -4, -2, radius * ease(1 - 2 * facing))
}

export function ducks(c, s, t, state) {
  const { w, shore, dock, titleScreen } = s
  const { growth, gap, passing, members } = duckFamily(s)
  const p = titleScreen ? s.lifeProgress : undefined
  const speed = titleScreen ? Math.min(w / 25, 74) : Math.min(w / 15, 96)
  // 从左岸水草后游出，在两排木桩之间的开阔水面停一停，再依次向石桥游远。
  const center = p != null ? w * (.507 - .57 * Math.max(0, 1 - p / .48) ** 2 + .012 * p)
    : titleScreen ? w * .445 + t * speed : (w * .51 + 80 + t * speed) % (w + 370) - 80
  // 第一年的超越保留完整距离。往后由栗顶领游，在当年妈妈停下的地方回头。
  const guide = members?.[2].marked && members[2].age >= 1 ? gap : 0
  const height = dock.water * (titleScreen && s.quiet && s.h > w ? .7 : 1)
  const unit = 1.16 * depthScale(s, waterDepth(s, shore + height * .24))
  const alert = 1 - ease(state.alarm / 1.2)
  // 过桩时走远侧水道。超越时先划出弧线，再回到妈妈的航线上。
  const group = [0, -80, gap].map((offset, i) => {
    const member = members?.[i]
    const marked = member?.marked ?? (titleScreen && i === 2)
    const yellow = member?.key.startsWith('yellow-')
    const feathers = member?.growth ?? (i ? growth : 1)
    const beat = t * (i ? 5.6 - 1.4 * feathers : 3.8) - i * 1.7
    const distance = (member?.offset ?? offset) - guide
    const leave = p == null ? 0 : ease((p - .723 + distance * .00045) / .19)
    const x = lerp(center + (distance + 2.5 * Math.sin(beat * .5)) * unit, .6 * w, leave)
    const channel = ease((x - dock.width) / (w * .12)) * ease((w - 320 * dock.pondScale - x) / (w * .12))
    const lane = .17 + channel * (.07 + .026 * Math.sin(2 * tau * x / w))
    const turn = marked ? .018 + .132 * passing : .022 * i + .16 * (member?.passing ?? 0)
    const y = shore + height * (lane + turn) * (1 - leave)
    const depth = waterDepth(s, y)
    const size = i ? lerp(marked ? .49 : .56, marked ? .79 : .86, feathers) : yellow ? .86 : 1
    return { x, y, depth, beat, marked, yellow, leave, look: member?.look,
      scale: size * 1.16 * depthScale(s, depth), feathers }
  })
  for (const { x, y, depth, beat, scale, marked, yellow, feathers, look, leave } of group.sort((a, b) => a.y - b.y)) {
    c.save()
    c.globalAlpha *= airFade(s, depth) * ease((1 - leave) / .12)
    c.translate(x, y)
    c.scale(scale, scale)
    oval(c, 1, 4, 32, 5, '#094d5780')
    oval(c, 17, 11 + Math.sin(beat), 11, 2.6, marked ? '#c0784591' : '#ffffe991')
    for (const side of [-1, 1]) {
      const glide = 1 - .55 * (look ?? 0)
      const width = (9 + 2 * Math.cos(beat) + 6 * alert) * glide
      line(c, '#edfff9af', 1.7, 26, 1, -5, 1 + side * 4, -46, side * width, -31 - 37 * glide, side * (width + 1))
    }
    duck(c, feathers, marked, beat, alert, look, yellow)
    c.restore()
  }
}
