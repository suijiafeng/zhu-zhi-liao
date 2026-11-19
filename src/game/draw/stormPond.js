import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { fill, line, oval, stroke } from './ink.js'

// 一截细梢被外侧的荷叶挂住。先画水里的鱼，再让小叶片挡住它。
export function drawFishShelter(c, scene, t, x, y, ebb) {
  const { seconds, days } = scene.stormStory
  const linger = 1 - ease((days - 12) / 23) * ease((ebb - 5) / 12)
  if (!linger) return
  const drift = 1 - ease((seconds + .1) / 1.6)
  const hide = ease((seconds - .2) / 1.65)
  const swim = Math.min(ebb, seconds - 2)
  const out = ease((swim - .68) / 3.4)
  const dark = scene.darkness
  c.save()
  c.translate(x - 72, y - 27)
  c.globalAlpha *= linger
  if (swim < 4.1 && scene.life !== 'egret') {
    c.save()
    c.globalAlpha *= .8 * ease(1 + seconds / 1.2) * (1 - out) * (1 - dark * .45)
    c.translate(-106 * (1 - hide) - 143 * out, 8 - 5 * hide + (6 - 3 * hide) * Math.sin(t * 2) - 36 * out)
    c.scale(1 - 2 * ease(swim / .68), 1)
    const sway = 4 * Math.sin(t * 9)
    c.beginPath()
    c.moveTo(-7, 0)
    c.lineTo(-18, sway - 5)
    c.lineTo(-18, sway + 5)
    fill(c, '#ea7325')
    oval(c, 0, 0, 11, 5, '#ff8c26', -.06, '#994623')
    oval(c, 1, -2, 6, 1.3, '#ffe098')
    oval(c, 7, -1, 1.5, 1.5, '#45212b')
    line(c, '#b9f5f89c', 1.1, -21, -3, -6, -2, 7, -4)
    c.restore()
  }
  c.globalAlpha *= ease((seconds + .22) / .86)
  c.translate(-90 * drift, -42 * drift)
  c.rotate(.23 + .76 * drift + .055 * Math.sin(t * 2.7))
  oval(c, 2, 6, 52, 8, '#0d343657')
  line(c, '#593d2c', 4.6, -44, -7, -5, 2, 49, 0)
  line(c, '#cc9966', 1.6, -44, -8, -5, 1, 49, -1)
  const leaf = mixColor('#6f9f36', '#97542a', ease(days / 18))
  for (const [base, tilt] of [[-6, .27], [20, -.48], [32, -.02]]) {
    c.save()
    c.translate(base, 1)
    c.rotate(tilt)
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(-14, -14, -33, -3)
    c.quadraticCurveTo(-13, 11, 0, 0)
    fill(c, mixColor(leaf, '#25483b', dark))
    stroke(c, '#354729', 1.2)
    line(c, '#f7e8a799', 1.3, -2, 0, -24, -2)
    c.restore()
  }
  c.restore()
}
