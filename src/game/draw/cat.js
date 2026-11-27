import { isScaringCat } from '../physics.js'
import { clamp } from '../utils.js'
import { ropeCutPoint } from './rope.js'
import { visitorBadge } from './visitorBadge.js'

const ink = '#572b24'
const cream = '#fff4d6'
const ginger = '#ef9138'
const stripe = '#b65122'

function stroke(c, color, width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

function fill(c, color, edge = 0) {
  c.fillStyle = color
  c.fill()
  if (edge) stroke(c, ink, edge)
}

function oval(c, x, y, rx, ry, color, edge, tilt = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2)
  fill(c, color, edge)
}

function tail(c, phase, alert, running) {
  // 尾梢比尾根慢半拍。受惊时先竖起，跑开后往身后拖。
  const sway = Math.sin(phase - 1.1)
  const x = -48 + alert * 18 + sway * 4
  const y = -26 - alert * 21 + Math.sin(phase) * 6
  c.save()
  c.beginPath()
  c.moveTo(-21, -18)
  c.bezierCurveTo(-47, -8 - alert * 14, x + (running ? 4 : 11), y - 13, x, y)
  stroke(c, ink, 11)
  stroke(c, ginger, 8)
  c.lineCap = 'butt'
  c.setLineDash([4, 6])
  stroke(c, stripe, 8)
  c.restore()
  oval(c, x, y, 4, 4, cream)
}

const paw = { x: 43, y: -25 }

function leg(c, front, near, phase, running, raised, swipe = 0) {
  const root = front ? 9 : -18
  const reach = Math.sin(phase) * (running ? 11 : 6)
  const lift = Math.max(0, Math.cos(phase)) * (running ? 7 : 4)
  const x = (root + (raised ? 13 : reach) + (near ? 0 : 4)) * (1 - swipe) + (paw.x - 1) * swipe
  const y = ((near ? -3 : -5) - (raised ? 11 : lift)) * (1 - swipe) + paw.y * swipe
  c.beginPath()
  c.moveTo(root, -16)
  c.quadraticCurveTo(root + (front ? -3 : -7) + 18 * swipe, -7, x, y)
  stroke(c, ink, 10)
  stroke(c, near ? ginger : '#bd612c', 7)
  oval(c, x + 1, y, 5.4, raised ? 5.4 : 3.5, near ? cream : '#f3cf9e', 1.2)
  if (raised) {
    oval(c, x + 1, y + 1.3, 2.6, 1.9, '#d67568')
    for (const dx of [-2.4, 0, 2.4]) oval(c, x + 1 + dx, y - 1.8, .9, 1.2, '#ed9988')
  }
}

function face(c, alert, blink, night, flick = 0) {
  c.save()
  c.translate(16, -23 - alert * 5)
  c.rotate(-.1 - alert * .13)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    if (flick) c.rotate(.23 * flick * side)
    c.beginPath()
    c.moveTo(4, -10)
    c.quadraticCurveTo(10, -16 - alert * 7, 15 - alert * 3, -17 - alert * 5)
    c.quadraticCurveTo(18, -14, 15, -1)
    c.closePath()
    fill(c, ginger, 1.7)
    c.beginPath()
    c.moveTo(8, -9)
    c.lineTo(14 - alert * 3, -14 - alert * 5)
    c.lineTo(14, -5)
    fill(c, '#f38e82')
    c.restore()
  }
  oval(c, 0, 0, 17, 13.5, cream, 1.8)
  c.save()
  c.clip()
  // 虎斑从额头分开，鼻梁和下巴留白。
  c.beginPath()
  c.moveTo(-18, 5)
  c.quadraticCurveTo(-1, 4, 2, -7)
  c.quadraticCurveTo(6, 3, 18, 4)
  c.lineTo(18, -15)
  c.lineTo(-18, -15)
  fill(c, ginger)
  for (const x of [-6, 0, 6]) oval(c, x, -13, 1.9, 5, stripe, 0, x * .055)
  c.restore()
  for (const side of [-1, 1]) {
    const x = 1.8 + side * 7
    if (blink) {
      c.beginPath()
      c.moveTo(x - 3, 0)
      c.quadraticCurveTo(x, 2.5, x + 3, 0)
      stroke(c, ink, 1.6)
    } else {
      oval(c, x, -.4, 3.8, 4 + alert, '#b9d876', 1.4)
      oval(c, x + .6, -1, 2.1 + alert * .8, 3.5 + alert, '#241b20')
      oval(c, x - .4, -2.8, 1.2, 1.2, '#fff')
    }
    oval(c, side * 11, 4, 3.3, 1.5, '#f5ac93')
    c.beginPath()
    for (const slope of [-1, 1]) {
      c.moveTo(side * 10, 5 + slope)
      c.quadraticCurveTo(side * 17, 4 + slope * 2, side * 23, 5 + slope * 4)
    }
    stroke(c, ink, 1.4)
    if (night) stroke(c, cream, .8)
  }
  if (alert) oval(c, 2, 7.5, 2.5, 2.6, '#963c36', 1.2)
  else {
    c.beginPath()
    c.moveTo(-2, 6)
    c.quadraticCurveTo(0, 9, 2, 5)
    c.quadraticCurveTo(4, 9, 6, 6)
    stroke(c, ink, 1.2)
  }
  oval(c, 2, 4.5, 2.1, 1.3, '#df7861', 1)
  c.restore()
}

// 猫扑在墙脚，前腿向前伸。翻掌时脚垫从爪尖后转出来。
function inspectPaw(c, near, reach, lift) {
  const x = (near ? 15 : 24) + reach * 14 + lift * 10
  const y = (near ? -4 : -7) - lift * 14
  c.beginPath()
  c.moveTo(near ? 3 : 12, -11 + reach * 2)
  c.quadraticCurveTo(x - 10, y + lift * 17, x, y)
  stroke(c, ink, 11)
  stroke(c, near ? ginger : stripe, 8)
  oval(c, x, y, 6 + lift, 3.5 + lift * 4, cream, 1.3)
  if (lift > .1) {
    c.save()
    c.globalAlpha *= lift
    oval(c, x, y + 1.5, 3.6, 2.6, '#cb6261')
    for (const dx of [-3, 0, 3]) oval(c, x + dx, y - 3, 1.25, 1.55, '#ef9890')
    c.restore()
  }
}

export function drawShadowHunter(c, pose, night) {
  const { x, y, wiggle, watch, reach, first, second, crouch, retreat } = pose
  c.save()
  c.translate(x, 1)
  oval(c, 0, 0, 32, 3.5, '#2f203473')
  c.translate(0, y)
  c.scale(1.12, 1.12)
  if (retreat > .5) c.scale(-1, 1)
  tail(c, 1.7 + wiggle * .5 + watch, .6 + .31 * wiggle - .45 * reach, false)
  leg(c, false, false, wiggle, false, false)
  oval(c, -6, -17 + crouch * 3, 22 + 5 * reach, 13 - 2 * crouch, ginger, 1.7, .17 * crouch)
  oval(c, -14 + 3 * wiggle, -16, 13, 14, ginger, 1.6)
  for (const dx of [-18, -12, -6]) oval(c, dx + 2 * wiggle, -25, 2, 4, stripe, 0, -.28)
  leg(c, false, true, -wiggle, false, false)
  oval(c, 9, -13, 4, 8, '#b62e24', 1, .36)
  oval(c, 9, -8, 3.4, 3.4, '#ffcb4f', .9)
  c.save()
  c.translate(5 * reach - 4 * first, 2 * crouch - 10 * (first + second))
  c.rotate(.15 * watch + .1 * reach + .2 * first + .33 * second)
  face(c, 0, reach > .93, night, watch)
  c.restore()
  inspectPaw(c, false, reach, second)
  inspectPaw(c, true, reach, first)
  c.restore()
}

export function drawCat(ctx, S, ev) {
  const { w, h, cy, cx } = S.layout
  const running = ev.stage === 'flee'
  const strike = ev.stage === 'strike'
  // 最后三步贴线。若起跳中途被吓退，先落回原来一侧再转身跑。
  const remaining = running ? ev.turnAt ?? 44 : ev.t
  const launch = strike ? 1 : clamp((21 - remaining) / 18, 0, 1)
  const fall = strike ? ev.t / ev.duration : running ? Math.min(1, (44 - ev.t) / 12) : 0
  const jump = !strike && S.broken ? 0 : launch * (2 - launch) * (1 - fall * fall)
  const startled = !running && isScaringCat(S)
  const progress = clamp(ev.scare / 80, 0, 1)
  const alert = running || startled ? 1 : 0
  const night = S.environment.night
  const side = ev.fromLeft ? 1 : -1
  const scale = clamp(h / 760, 1, 1.25)
  // 刚探头就能看到眼睛。宽屏上补足最后一跃，避免在半路消失。
  const edge = ev.fromLeft ? ev.px : w - ev.px
  const room = Math.min(55, S.layout.toyWidth * .4)
  const lead = 45 - (45 + room) * clamp(edge / (cx - 55), 0, 1)
  const exit = running ? Math.max(0, cx - 230) * (1 - ev.t / 44) ** 2 : 0
  const x = strike ? cx - side * (55 + room) : ev.px + side * (lead - exit)
  // 竖屏的右侧握柄更靠上，木托也随之上移，避开手指。
  const y = Math.min(h - 252, cy + h * (w < h && !ev.fromLeft ? .21 : .27))
  const phase = S.reducedMotion ? .8 : running ? (44 - ev.t) * .45 : S.tick * .12
  const bob = S.reducedMotion ? 0 : Math.sin(phase * 2) * (running ? 4 : 1.2)

  if (!running && !strike) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(scale, scale)
    visitorBadge(ctx, -5 * side, 1, progress, startled ? '#ffdf58' : '#ffa03e', jump)
    ctx.restore()
  }

  ctx.save()
  if (jump) {
    // 原点从脚底移到近侧前爪。转向、晃竿或转屏时，掌心仍落在实际断点上。
    const cut = ropeCutPoint(S)
    ctx.translate(x + (cx + cut.x - x) * jump, y + (cy + cut.y - y) * jump)
    if (strike) ctx.globalAlpha *= Math.min(1, (1 - fall) * 2)
  } else ctx.translate(x, y + bob - (running ? 5 : 0))
  ctx.scale(side * (running && !jump ? -scale : scale), scale)
  if (jump) {
    if (!S.reducedMotion) ctx.rotate(jump * (-.5 + fall * .85))
    ctx.translate(-paw.x * jump, -paw.y * jump)
  }
  ctx.lineJoin = ctx.lineCap = 'round'
  tail(ctx, phase * .65, running ? .28 : Math.max(progress, alert), running)
  leg(ctx, true, false, phase + Math.PI, running, false)
  leg(ctx, false, false, phase, running, false)
  const coat = ctx.createLinearGradient(0, -31, 0, -5)
  coat.addColorStop(0, night ? '#ffe290' : '#ffc367')
  coat.addColorStop(.55, ginger)
  coat.addColorStop(1, '#ca5d21')
  oval(ctx, -6, -17, 22, 13, coat, 1.9)
  oval(ctx, -2, -11, 15, 6, cream)
  for (const dx of [-15, -8, -1]) oval(ctx, dx, -24, 2.1, 5, stripe, 0, -.31)
  leg(ctx, false, true, phase + Math.PI, running, false)
  oval(ctx, 7, -14, 4, 9, '#c23421', 1, .38)
  oval(ctx, 6, -8, 3.8, 3.8, '#ffc544', 1.1)
  oval(ctx, 5, -9, 1.2, 1.1, cream)
  face(ctx, alert, !S.reducedMotion && !alert && S.tick % 169 < 6, night)
  leg(ctx, true, true, phase, running, startled || jump > .25, jump)
  if (strike && ev.t < 6 && !S.reducedMotion) {
    ctx.beginPath()
    for (const a of [-1, -.3, .4]) {
      const r = 9 + ev.t
      ctx.moveTo(paw.x + r * Math.cos(a), paw.y + r * Math.sin(a))
      ctx.lineTo(paw.x + (r + 6) * Math.cos(a), paw.y + (r + 6) * Math.sin(a))
    }
    stroke(ctx, ink, 3.2)
    stroke(ctx, cream, 1.8)
  }
  ctx.restore()
}
