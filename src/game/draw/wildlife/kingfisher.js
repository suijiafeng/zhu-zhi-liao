import { ease } from '../../environment/time.js'
import { clamp } from '../../utils.js'
import { eye, fill, lerp, line, oval, splash } from '../ink.js'
import { airFade, depthScale, waterDepth } from '../perspective.js'

// 翼尖稍晚于腕部翻转。扎水前，飞羽向短尾收拢。
function wing(c, phase, spread, far) {
  const wrist = -5 - 13 * spread * Math.sin(phase)
  const x = -24 + 12 * spread
  const y = -3 - 32 * spread * Math.sin(phase - .47)
  c.beginPath()
  c.moveTo(4, -3)
  c.quadraticCurveTo(2, wrist, x, y)
  c.lineTo(x - 5, y * .84)
  c.lineTo(x - 9, y * .78 + 2)
  c.quadraticCurveTo(-19, wrist + 12, -5, 4)
  fill(c, far ? '#134973' : '#0878a5', '#133d54')
  if (far) return
  line(c, '#56dedb', 2.6, 2, -3, -4, wrist * .74, x, y)
  for (let i = 0; i < 3; i++) {
    oval(c, -6 - i * 4, lerp(wrist, y, .15 * i) * .68 + 3, 1.5, 1, '#abeade')
  }
}

function bird(c, phase, spread, watch) {
  c.save()
  c.scale(.67, .91)
  wing(c, phase + .48, spread, true)
  c.restore()
  line(c, '#154168', 7, -12, 0, -26, 2)
  line(c, '#ea6730', 2, -4, 7, -12, 10, -15, 8)
  oval(c, 0, 0, 17, 11, '#f58b23', -.14, '#422f30')
  oval(c, -3, -5, 17, 7, '#10babf', -.12)
  oval(c, 13, 0, 5, 8, '#fff2d0', .7)
  wing(c, phase, spread, false)
  c.translate(12, -7)
  c.rotate(.55 * watch)
  oval(c, 0, 0, 12, 10, '#087e9e', 0, '#0b405a')
  oval(c, -4, 3, 7, 4, '#f59331', -.28)
  oval(c, -11, 4, 4, 2, '#fff5db', -.43)
  for (let i = -2; i <= 2; i++) oval(c, i * 4, -8 + i * i, 1.6, 1.1, '#69ece5')
  line(c, '#113349', 4, -2, 0, 9, -1)
  c.beginPath()
  c.moveTo(9, -3)
  c.lineTo(32, 1)
  c.lineTo(9, 2)
  fill(c, '#162d3f')
  line(c, '#e49745', 1.3, 10, 2, 25, 1)
  eye(c, 5, -1, 3)
}

export function kingfisher(c, s, t) {
  const { w, shore, dock, lifeProgress: p, lifeDuration = 11 } = s
  const high = (s.yearIndex + s.worldSeed) % 2 === 1
  const target = w * (high ? .39 : .415)
  // 退水的日子从晒背石后方入水，整趟飞行沿用同一个落点。
  const water = shore + dock.water * (s.dryDay ? .245 : .31)
  const depth = waterDepth(s, water)
  const enter = 1 - ease(p / .3)
  const leave = ease((p - .64) / .35)
  const distance = depth * (1 - .68 * (enter + leave))
  // 竖屏竹知了悬在河心上方，悬停和俯冲都从它下方经过。
  const narrow = ease((1.1 - w / s.h) / .45)
  const size = depthScale(s, distance) * (1 + .22 * narrow)
  const watch = ease((p - .22) / .1) * (1 - ease((p - .4) / .06))
  // 俯冲加速，没入水面后才转向。出水时先拔高，再贴着左岸飞远。
  const dive = clamp((p - .42) / .095, 0, 1) ** 2
  const rise = 1 - clamp((.67 - p) / .15, 0, 1) ** 2
  const out = p > .517
  const spread = 1 - ease((p - .41) / .06) + ease((p - .53) / .06)
  const height = Math.min(shore * lerp(high ? .53 : .43, high ? .27 : .23, narrow), 590)
  const hover = height * (1 - .33 * rise) + 9 * Math.sin(t * 4) - 42 * Math.sin(enter * Math.PI * 2)
  // 方屏上悬停时让出竹蝉的红穗，向水面收翅时再回到原定的落点。
  const room = s.titleScreen && s.quiet ? ease((1.42 - w / s.h) / .38) * ease((w / s.h - .58) / .18) : 0
  const flight = 1 - dive + rise
  const x = lerp(target - w * (.07 * flight + .105 * room * flight * (2 - flight)), -.04 * w, enter + leave)
  const y = lerp(water + 46 * size, water - hover - leave * 120, 1 - dive + rise)
  const pitch = out ? -1.12 + .95 * rise : .08 + .16 * watch + 1.27 * ease((p - .4) / .075)
  c.globalAlpha *= airFade(s, distance)
  c.save()
  c.beginPath()
  c.rect(0, 0, w, water)
  c.clip()
  c.translate(x, y)
  // 翼下甩出的水珠一颗颗落回去，随飞行方向拖开。
  for (let i = 0; i < 6; i++) {
    const age = (p - .54) * lifeDuration - i * .075
    if (age < 0 || age > .56) continue
    c.save()
    c.globalAlpha *= 1 - ease(age / .56)
    oval(c, size * (9 + age * (52 + i * 9)), size * (7 + age * (160 + 460 * age)), 2 * size, 3 * size, '#d3fcff', -.3)
    c.restore()
  }
  c.scale(out ? -size : size, size)
  c.rotate(pitch)
  bird(c, t * 26, spread, watch)
  c.restore()
  splash(c, target, water, (p - .506) * lifeDuration, .86 * size)
}
