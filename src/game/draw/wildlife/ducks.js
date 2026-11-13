import { duckFamily } from '../../environment/ducks.js'
import { ease } from '../../environment/time.js'
import { mixColor } from '../color.js'
import { tau, eye, fill, lerp, line, oval } from '../ink.js'
import { airFade, depthScale, waterDepth } from '../perspective.js'

function duck(c, growth, marked, beat, alert) {
  const feathers = mixColor('#ffe573', marked ? '#fff1c9' : '#fffbed', growth)
  const outline = mixColor('#995322', marked ? '#85482b' : '#547483', growth)
  const wing = marked ? '#b96a32' : mixColor('#ffbe36', '#c1dfe0', growth)
  const head = lerp(15, 12, growth)
  const lift = lerp(23, 31, growth) + 2 * Math.sin(beat) + 5 * alert
  const reach = 16 + Math.cos(beat) * 2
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
  c.moveTo(head - 3, 1)
  c.quadraticCurveTo(head + 3, 4, head + 11, 3)
  c.quadraticCurveTo(head + 8, 10, head - 4, 7)
  fill(c, '#ff9028', '#a44921')
  oval(c, 0, 5, 3.8, 1.9, '#ffa373')
  eye(c, 4, -2, lerp(3.4, 2.65, growth))
}

export function ducks(c, s, t, state) {
  const { w, shore, dock, titleScreen } = s
  const { growth, gap, passing } = duckFamily(s)
  const speed = titleScreen ? Math.min(w / 25, 74) : Math.min(w / 15, 96)
  const center = titleScreen ? w * .445 + t * speed : (w * .51 + 80 + t * speed) % (w + 370) - 80
  const height = dock.water * (titleScreen && s.quiet && s.h > w ? .7 : 1)
  const unit = 1.16 * depthScale(s, waterDepth(s, shore + height * .24))
  const alert = 1 - ease(state.alarm / 1.2)
  // 过桩时走远侧水道。超越时先划出弧线，再回到妈妈的航线上。
  const group = [0, -80, gap].map((offset, i) => {
    const marked = titleScreen && i === 2
    const beat = t * (i ? 5.6 - 1.4 * growth : 3.8) - i * 1.7
    const x = center + (offset + 2.5 * Math.sin(beat * .5)) * unit
    const channel = ease((x - dock.width) / (w * .12)) * ease((w - 320 * dock.pondScale - x) / (w * .12))
    const lane = .17 + channel * (.07 + .026 * Math.sin(2 * tau * x / w))
    const turn = marked ? .018 + .132 * passing : .022 * i
    const y = shore + height * (lane + turn)
    const depth = waterDepth(s, y)
    const size = i ? lerp(marked ? .49 : .56, marked ? .79 : .86, growth) : 1
    return { x, y, depth, beat, marked, scale: size * 1.16 * depthScale(s, depth), age: i ? growth : 1 }
  })
  for (const { x, y, depth, beat, scale, marked, age } of group.sort((a, b) => a.y - b.y)) {
    c.save()
    c.globalAlpha *= airFade(s, depth)
    c.translate(x, y)
    c.scale(scale, scale)
    oval(c, 1, 4, 32, 5, '#094d5780')
    oval(c, 17, 11 + Math.sin(beat), 11, 2.6, marked ? '#c0784591' : '#ffffe991')
    for (const side of [-1, 1]) {
      const width = 9 + 2 * Math.cos(beat) + 6 * alert
      line(c, '#edfff9af', 1.7, 26, 1, -5, 1 + side * 4, -46, side * width, -68, side * (width + 1))
    }
    duck(c, age, marked, beat, alert)
    c.restore()
  }
}
