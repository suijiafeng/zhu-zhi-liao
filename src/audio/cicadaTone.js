import { clamp } from '../game/utils.js'

function smooth(x) {
  const p = clamp(x, 0, 1)
  return p * p * (3 - 2 * p)
}

// A1「轻摩擦」试听最快时每步转 .352 弧度。再快只加密节奏，保留音高和力度上限。
const MAX_DRIVE = 2 * .352
const OUTPUT_GAIN = .831

export function cicadaTone(phase, drive, load) {
  const swell = smooth(phase / .23) * (1 - smooth((phase - .34) / .58))
  const open = smooth((phase - .035) / .29) * (1 - smooth((phase - .41) / .48))
  const effort = clamp(drive, 0, MAX_DRIVE)
  const energy = effort ** .79 * smooth((effort - .042) * 5.7)
  const angle = phase * 2 * Math.PI - Math.PI / 2
  return {
    pitch: (86 + 117 * effort) * (1 + .035 * Math.sin(angle - .5)),
    tremolo: 26 + .7 * 30 * effort / (2 * Math.PI),
    throat: 418 + 640 * open,
    mouth: 980 + 558 * open,
    friction: .085 * (.8 + .2 * load),
    gain: OUTPUT_GAIN * energy * (.14 + .86 * swell) * (.9 + .1 * load),
  }
}

export function swingTone({ swing, speed, angle, direction, pinched, broken, flight }) {
  if (pinched || broken || flight || speed < .02) return null
  // 绕杆梢的真实角度决定发声位置。正反甩都从上方起音，跨越 ±π 时连续。
  // 减少动态效果时没有摆锤数据，仍可跟着游戏的转角听节奏。
  const turn = ((swing?.angle ?? angle) / (2 * Math.PI) + .25) * direction
  const phase = turn - Math.floor(turn)
  const rate = swing ? Math.abs(swing.rate) : speed
  const load = clamp(Math.sqrt(swing ? swing.pull : speed * speed) / .34, 0, 1)
  // 松绳穿过圆心时转角可能突变，不能由此产生高音。松手后只跟随剩余惯性。
  const contact = swing ? smooth((swing.radius / swing.lineLength - .84) / .16) : 1
  const drive = clamp(2 * Math.min(speed * 1.15, rate * .84 + speed * .16) * contact, 0, 1)
  if (drive <= .042) return null
  return cicadaTone(phase, drive, load)
}
