import { clamp } from '../game/utils.js'

function smooth(x) {
  const p = clamp(x, 0, 1)
  return p * p * (3 - 2 * p)
}

// 每圈从低沉的「呜」打开到「哇」，先收音，再等下一圈。
// 竹筒的固有共鸣保持不变，拉力只影响激励的强弱、音高和摩擦声。
export function cicadaTone(phase, drive, load) {
  const swell = smooth(phase / .23) * (1 - smooth((phase - .34) / .36))
  const open = smooth((phase - .035) / .31) * (1 - smooth((phase - .41) / .48))
  const energy = drive ** .79 * smooth((drive - .042) / .175)
  return {
    pitch: (86 + 118 * drive + 13 * load) * (1 + .035 * Math.sin(phase * 2 * Math.PI - 2.07)),
    throat: 418 + (620 + 68 * load) * open,
    mouth: 980 + 525 * open,
    friction: .13 + .15 * load,
    gain: .72 * energy * (.06 + .94 * swell) * (.56 + .44 * load),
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
