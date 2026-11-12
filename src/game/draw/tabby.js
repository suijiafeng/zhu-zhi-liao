import { clamp } from '../utils.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'

function oval(c, x, y, rx, ry, color, tilt = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2)
  c.fill()
}

function stroke(c, color, width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

function pose(scene, t, alert, x, y, size) {
  const { idle = t, start = 0, scare = 0, flying, targetX, targetY } = scene.motion ?? {}
  const wake = Math.max(start, scare, alert)
  const listen = Math.max(start, alert)
  const prey = scene.prey
  const near = prey && scene.life === 'butterfly'
    ? ease(1 - Math.hypot((prey.x - x) / size - 74, (prey.y - y) / size + 74) / 66)
    : 0
  const attention = (1 - wake) * (scene.lifeAlpha ?? 1)
  const hunt = near * attention
  const fish = prey && scene.life === 'koi'
    ? attention * ease((prey.x - x + size * 75) / (size * 180)) : 0
  const gaze = fish ? Math.atan2(prey.y - y + size * 25, Math.max(size * 24, prey.x - x)) : 0

  // 放飞和惊吓会打断休息。身体先缩后弹，前爪比头部晚半拍跟上。
  const phase = idle % 39
  const quiet = (1 - wake) * (1 - hunt) * (1 - fish)
  const sleep = ease((phase - 20) / 2) * ease((39 - phase) / 2) * (1 - wake) * (1 - hunt)
  const bask = scene.weather === 'clear' && !scene.night
    ? quiet * ease(phase / 2) * ease((6 - phase) / 1.4) * (1 - sleep) : 0
  const lick = quiet * ease(phase - 6) * ease(11 - phase) * (1 - sleep)
  const stretch = quiet * ease((phase - 13) / 1.4) * ease((18 - phase) / 1.5) * (1 - sleep)
  const spring = Math.sin(Math.PI * clamp((1 - scare) * 3.7, 0, 1))
  const pounce = hunt * (.63 + .37 * Math.sin(8 * t))
  const chin = flying ? Math.atan2(targetY - y, Math.max(40, targetX - x)) * .57
    : -.13 - listen * .36 + Math.sin(t * 1.25) * .085
  const tilt = chin + (.13 + .62 * gaze) * fish * (1 - sleep) + (.57 + .12 * Math.sin(8 * t)) * lick
    + .22 * stretch + .31 * sleep - .17 * bask - .12 * hunt
  const dx = 2 + 7 * fish + 21 * pounce + 45 * stretch + 25 * sleep - 8 * spring
  const dy = -78 - listen * 5 + Math.sin(t * 2.5) + fish * 14 * (1 - sleep) + lick * 16 + stretch * 46 + sleep * 55
  return { dx, dy, tilt, wake, sleep, bask, lick, stretch, pounce, spring, start }
}

function face(c, t, breeze, { dark, white, coat }, pose) {
  const { tilt, wake, start, spring, lick, sleep, bask } = pose
  c.translate(pose.dx, pose.dy)
  c.rotate(tilt)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(side * 14, -12)
    const flick = .37 * Math.max(0, Math.cos(2.4 * t + side)) ** 20 + .19 * start * Math.sin(29 * t + side)
    c.rotate(side * (.33 - .28 * wake + .55 * spring + .21 * sleep + flick) + breeze * .09)
    c.beginPath()
    c.moveTo(-11, 7)
    c.quadraticCurveTo(-5, -14, 2, -20)
    c.quadraticCurveTo(9, -11, 10, 7)
    c.fillStyle = '#ff9f31'
    c.fill()
    stroke(c, white, 2)
    oval(c, 1, -4, 4.6, 10, '#cc5b37')
    c.restore()
  }
  oval(c, 0, 0, 26, 22, coat)
  oval(c, -18, -1, 7, 2.4, dark, .24)
  oval(c, -18, 6, 6, 1.9, dark, -.18)
  for (const i of [-1, 0, 1]) oval(c, 3 + i * 7, -16, 2.1, 6 - Math.abs(i), dark, -.2)
  oval(c, 14, 11, 14, 9, white, -.4)
  oval(c, 27, 5, 3, 2, '#873923')
  const blink = Math.max(0, Math.cos(t * 1.43 - 2)) ** 110
  const eye = 1 - Math.max(blink, bask, sleep, lick * .9)
  oval(c, 16, -2, 3.7, 1 + eye * (4 + wake + spring), '#361c20')
  if (eye > .15) oval(c, 17.4, -3.5, 1.25, 1.4 * eye, '#fff')
  if (lick > .7) oval(c, 21, 15, 3.4, 3.8 + 3.2 * Math.sin(8 * t), '#ce5952', -.15)
  for (let i = -1; i < 2; i++) {
    c.beginPath()
    c.moveTo(13, 8 + i * 2)
    c.quadraticCurveTo(28, 6, 39 + i * 3, 8 + i * 6 + breeze * 2)
    stroke(c, white, 1.2)
  }
}

function paw(c, x, y, u, v, { dark, white, coat }) {
  c.beginPath()
  c.moveTo(x, y)
  c.quadraticCurveTo(x + 4, y * .35 + v * .65, u, v)
  stroke(c, dark, 14)
  stroke(c, coat, 12)
  oval(c, u, v, 8, 5, white)
}

function body(c, t, colors, pose) {
  const { dark, white, coat } = colors
  const { dx, dy, wake, sleep, stretch, pounce, lick } = pose
  const haunch = -23 - 19 * stretch + 7 * sleep - 4 * pounce
  paw(c, dx, dy + 25, 11 + 55 * stretch, -5, colors)
  c.beginPath()
  c.moveTo(-27, -8)
  c.bezierCurveTo(-48 - sleep * 16, haunch - 28, dx - 13, dy + 32, dx - 16, dy + 2)
  c.lineTo(dx + 13, dy)
  c.bezierCurveTo(dx + 29, dy + 44, dx + 4, -25, dx + 19, -7)
  c.quadraticCurveTo(0, 4, -27, -8)
  c.fillStyle = coat
  c.fill()
  stroke(c, dark, 1.4)
  oval(c, dx + 13, dy * .5, 8, -dy * .33, white, .06)
  oval(c, -13 - sleep * 6, haunch, 19, 17, coat)
  for (let i = 0; i < 3; i++) {
    const u = i * .22
    oval(c, -18 + u * (dx + 4), haunch - 4 + u * (dy - haunch), 10 - i, 2.8, dark, -.31 - .8 * stretch)
  }
  oval(c, -8, -5, 10, 5, white)
  const flick = Math.max(0, Math.sin(t * 1.65 - .7)) ** 4
  const lift = -6 - (21 * flick + 13 * wake) * (1 - sleep) - 32 * stretch
  const tip = 40 + Math.sin(2.3 * t) * 6 - 102 * stretch
  c.beginPath()
  c.moveTo(-22, haunch * .36)
  c.bezierCurveTo(-11 - 30 * stretch, 4, tip + 7, 6, tip, lift)
  stroke(c, dark, 15)
  stroke(c, '#f7a337', 12)
  c.setLineDash([4, 10])
  stroke(c, dark, 11)
  c.setLineDash([])
  oval(c, tip, lift, 6.4, 7.3, white)

  const pawX = dx + 17 + 27 * pounce + 9 * stretch - 6 * lick
  const pawY = -5 - 66 * pounce - 31 * lick
  paw(c, dx + 4, dy * .53, pawX, pawY, colors)
}

// 四爪交替落在木板上。步相按走过的距离计算，慢慢走回来时步幅也会缩短。
function trot(c, colors, distance, returning, state) {
  const { coat, dark, white } = colors
  const stride = returning ? 74 : 104
  const phase = distance * Math.PI * 2 / stride
  const back = -38 + 3 * Math.sin(2 * phase)
  const tail = returning ? -49 : -15
  c.beginPath()
  c.moveTo(-28, back)
  c.bezierCurveTo(-55, back + 6, -60, tail, -85, tail - 9 + 6 * Math.cos(phase))
  stroke(c, dark, 14)
  stroke(c, '#f7a337', 11)
  c.setLineDash([4, 9])
  stroke(c, dark, 11)
  c.setLineDash([])
  for (const side of [1, -1]) {
    for (const leg of [1, -1]) {
      const beat = phase + (side === leg ? 0 : Math.PI) + leg * .4
      const hip = leg * 25
      const step = Math.sin(beat) * stride * .17
      const lift = Math.max(0, Math.cos(beat)) * 13
      paw(c, hip, back, hip + step, -5 - lift, colors)
    }
    if (side === 1) {
      oval(c, 0, back, 43, 20, coat)
      oval(c, 12, back + 11, 23, 7, white)
      for (const x of [-22, -10, 2]) oval(c, x, back - 11, 3, 8, dark, -.26)
    }
  }
  state.dx = 38
  state.dy = back - 15
  state.tilt = .07 + .08 * Math.sin(2 * phase)
}

export function drawTabby(c, scene, t, breeze, alert) {
  const { darkness, dock, shelter, returning } = scene
  const { x, y, size } = dock.cat
  const state = pose(scene, t, Math.max(alert, ease(shelter / .11)), x, y, size)
  const travel = Math.max(0, (shelter - .12) / .88) * (x + size * 100)
  c.save()
  c.translate(x - travel, y + Math.min(x, travel) / dock.width * 44 * dock.deckScale)
  c.scale(size, size)
  if (travel && !returning) c.scale(-1, 1)
  const dark = mixColor('#a64215', '#652e29', darkness)
  const white = mixColor('#fff7dc', '#ffdb9d', darkness)
  const coat = c.createLinearGradient(-31, -11, 21, -28)
  coat.addColorStop(0, dark)
  coat.addColorStop(.34, '#ed822a')
  coat.addColorStop(.67, '#ffb841')
  coat.addColorStop(1, white)
  const colors = { dark, white, coat }
  oval(c, -8, 0, 53 + state.stretch * 23, 8, '#38192657')
  c.translate(0, -9 * state.spring)
  if (travel) trot(c, colors, (returning ? -travel : travel) / size, returning, state)
  else body(c, t, colors, state)
  face(c, t, breeze, colors, state)
  c.restore()
}
