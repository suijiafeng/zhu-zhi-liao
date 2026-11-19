import { stormStone } from '../environment/pond.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { fill, line, oval, stroke } from './ink.js'
import { airFade, waterDepth } from './perspective.js'

// 石头与龟共用同一块轮廓。泥线贴在石面，龟爬上来时能盖住它。
function stone(c, mud) {
  oval(c, 1, 5, 62, 9, '#063d4366')
  c.beginPath()
  c.moveTo(-55, 0)
  c.quadraticCurveTo(-35, -34, 21, -25)
  c.lineTo(54, -2)
  c.quadraticCurveTo(19, 7, -55, 0)
  fill(c, '#737a72', '#3f615c')
  if (mud) {
    c.save()
    c.clip()
    c.globalAlpha *= mud
    line(c, '#77503b', 6, -54, -10, -37, -11, -18, -9, 6, -12, 20, -10, 52, -13)
    line(c, '#dbad71', 2.5, -49, -13, -37, -14, -18, -12, 6, -15, 20, -13, 43, -16)
    oval(c, -28, -6, 4, 2, '#ae794c')
    oval(c, 14, -7, 2, 3, '#84563c')
    c.restore()
  }
  oval(c, -5, -22, 30, 5, '#c2b79a')
  oval(c, 13, 1, 42, 1.5, '#ffffdc8a')
}

// 小龟进出场时淡入淡出，已出水的空石留在原地。
export function drawBaskingStone(c, s) {
  const stage = stormStone(s)
  if (!stage) return stone(c, 0)
  c.save()
  if (s.lifeAlpha > 0 && s.lifeAlpha < stage.alpha) {
    c.globalAlpha = Math.min(1, c.globalAlpha * stage.alpha / s.lifeAlpha)
  }
  stone(c, stage.mud)
  c.restore()
}

export function drawEmptyStone(c, s, t) {
  if (s.life === 'turtle' && s.lifeAlpha !== 0) return
  const stage = stormStone(s)
  if (!stage?.alpha) return
  const y = s.shore + (s.quiet ? (s.h > s.w ? .22 : .34) : .65) * s.dock.water
  const depth = waterDepth(s, y)
  const k = s.dock.pondScale
  c.save()
  c.globalAlpha *= airFade(s, depth) * stage.alpha
  c.translate(s.dock.width + 96 * k, y)
  c.scale(k, k)
  const { rise, mud } = stage
  if (!rise) stone(c, mud)
  else {
    // 石头不动，水线逐渐没过石顶，只留水下的暗影和迎流的一道亮纹。
    const level = 14 - rise * (45 + 2 * Math.sin(t * 4))
    c.save()
    c.globalAlpha *= rise
    oval(c, -3, -9, 58, 14, '#16444963')
    c.restore()
    c.save()
    c.beginPath()
    c.rect(-70, -40, 140, 40 + level)
    c.clip()
    stone(c, mud)
    c.restore()
    c.globalAlpha *= ease(rise * 6)
    oval(c, -7 * rise, level, 57 - 19 * rise, 1.8, '#defafab3')
    oval(c, 15 * Math.sin(t * 3), level + 5, 24, .9, '#fffccb90')
  }
  c.restore()
}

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
