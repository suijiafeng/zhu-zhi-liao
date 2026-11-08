import { FEVER_TICKS, FLIGHT_TICKS } from '../constants.js'
import { GUIDE_FADE_TICKS, isLeisureSinging } from '../modes/leisure.js'
import { practicePinchReady } from '../modes/practice.js'
import { breakThreshold, inZone, isQuietForNap, isScaringCat } from '../physics.js'
import { clamp } from '../utils.js'
import { swingAxes } from '../swing.js'
import { rodPose } from '../rod.js'
import { roundRect } from './paths.js'

const TAU = Math.PI * 2
const cueFont = '"Yuanti SC", "PingFang SC", "Microsoft YaHei", sans-serif'

function glint(ctx, x, y, size) {
  ctx.beginPath()
  ctx.moveTo(x, y - size)
  ctx.quadraticCurveTo(x, y, x + size * .8, y)
  ctx.quadraticCurveTo(x, y, x, y + size)
  ctx.quadraticCurveTo(x, y, x - size * .8, y)
  ctx.quadraticCurveTo(x, y, x, y - size)
  ctx.fill()
}

function chevrons(ctx, rx, ry, a, direction) {
  ctx.save()
  ctx.translate(rx * Math.cos(a), ry * Math.sin(a))
  ctx.rotate(Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)))
  ctx.scale(direction, 1)
  ctx.beginPath()
  for (const dx of [-8, 4]) {
    ctx.moveTo(dx - 4, -7)
    ctx.lineTo(dx + 3, 0)
    ctx.lineTo(dx - 4, 7)
    ctx.lineTo(dx + 1, 7)
    ctx.lineTo(dx + 9, 0)
    ctx.lineTo(dx + 1, -7)
    ctx.closePath()
  }
  ctx.lineWidth = 1.3
  ctx.strokeStyle = '#e29618'
  ctx.stroke()
  ctx.fillStyle = '#fffdd7'
  ctx.fill()
  ctx.restore()
}

// Mouse and touch turns use the polar angle, not the ellipse parameter.
// This keeps the pace reproducible even on a very wide landscape screen.
export function guidePhase(S) {
  const { orbitX, orbitY } = S.layout
  return Math.atan2(orbitX * Math.sin(S.guideAngle), orbitY * Math.cos(S.guideAngle))
}

function guideOpacity(S) {
  if (S.pinched) return 0
  if (S.leisure) return S.leisure.guide / GUIDE_FADE_TICKS
  if (S.practice) {
    if ((S.practice.step === 3 && practicePinchReady(S)) || S.flyCharge >= 100) return 0
    return S.speed > .05 ? .76 : 1
  }
  return clamp(1 - S.speed / .1, 0, 1)
}

function orbitColor(S, danger) {
  if (danger) return '#ff4a21'
  if (S.pinched) return '#8cd5cf'
  if (S.leisure) {
    if (S.leisure.armed) return '#ffd55c'
    return isLeisureSinging(S) ? '#72ffcf' : '#ffb854'
  }
  if (S.event?.type === 'cat' && S.event.stage === 'stalk') {
    return isScaringCat(S) ? '#ff851b' : '#ffd697'
  }
  if (S.event?.type === 'nap' && isQuietForNap(S)) return '#8cd5cf'
  return inZone(S) ? '#9fffd3' : '#ffce82'
}

export function drawOrbit(ctx, S) {
  const { cx, cy, orbitX: rx, orbitY: ry } = S.layout
  const danger = S.speed > breakThreshold(S)
  const axes = swingAxes(S)
  const { dx, dy } = rodPose(S)
  const x = (S.cicX - dx) / axes.rx
  const y = (S.cicY - dy) / axes.ry
  const phase = Math.atan2(y, x)
  const tick = S.reducedMotion ? 0 : S.tick
  const aura = orbitColor(S, danger)
  const intensity = clamp(S.speed / .14, 0, 1) * (S.pinched ? .15 : 1)
  const guide = guideOpacity(S)
  ctx.save()
  ctx.translate(cx, cy)
  ctx.lineCap = 'round'
  // 起手时给出画圈方向，甩起来后只留下蝉翼扫过的一段光。
  if (guide > 0) {
    ctx.globalAlpha = guide
    ctx.beginPath()
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU)
    ctx.strokeStyle = '#fffce6ae'
    ctx.lineWidth = 1.6
    ctx.shadowColor = '#305b6988'
    ctx.shadowBlur = 3
    ctx.stroke()
    const a = guidePhase(S)
    chevrons(ctx, rx, ry, a, S.direction)
    chevrons(ctx, rx, ry, a + Math.PI, S.direction)
  }
  ctx.shadowColor = aura
  ctx.shadowBlur = 5
  // Draw the short arc behind the toy, whichever way it started.
  const radius = Math.hypot(x, y)
  const direction = Math.sign(S.swing?.rate || S.direction)
  const span = radius < .1 ? 0 : (.88 + Math.min(.38, S.speed) * 4) * intensity * axes.orbit
  if (span > 0) {
    const from = phase - direction * span
    const trail = ctx.createLinearGradient(
      dx + axes.rx * radius * Math.cos(from), dy + axes.ry * radius * Math.sin(from),
      S.cicX, S.cicY,
    )
    trail.addColorStop(0, aura + '00')
    trail.addColorStop(.62, aura + '99')
    trail.addColorStop(1, '#fffce6')
    ctx.beginPath()
    ctx.ellipse(dx, dy, axes.rx * radius, axes.ry * radius, 0, from, phase, direction < 0)
    ctx.strokeStyle = trail
    ctx.globalAlpha = intensity
    ctx.lineWidth = 2.6
    ctx.stroke()
  }
  ctx.shadowBlur = 0
  if (!S.reducedMotion && !S.pinched && span > 0) {
    const sparks = S.fever ? 16 : 5
    for (let i = 0; i < sparks; i++) {
      const age = (i / sparks + tick * .017) % 1
      const t = phase - direction * age * span
      const spread = (6 + age * 18) * Math.sin(i * 17.3)
      const x = dx + Math.cos(t) * (axes.rx * radius + spread)
      const y = dy + Math.sin(t) * (axes.ry * radius + spread)
      ctx.globalAlpha = (1 - age) * intensity
      ctx.fillStyle = i % 3 ? '#fff1b1' : aura
      glint(ctx, x, y, 1.7 + (1 - age) * (i % 6))
    }
  }
  ctx.restore()
}

// Short, staggered bursts behind the flight. Their timing comes entirely
// from the simulation so pausing, resuming and slow displays stay in sync.
export function drawFireworks(ctx, S) {
  if (S.reducedMotion || !(S.flight || S.fever)) return
  const { w, h } = S.layout
  const age = S.flight ? FLIGHT_TICKS - S.flight : FEVER_TICKS - S.fever
  const palette = ['#ffe793', '#93ffde', '#ff9173']
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineWidth = 1.8
  for (let i = 0; i < 3; i++) {
    const t = (age - i * 19) / 57
    if (t <= 0 || t >= 1) continue
    const x = w * [.25, .77, .54][i]
    const y = h * [.28, .31, .22][i]
    ctx.strokeStyle = palette[i]
    ctx.fillStyle = '#fff7c8'
    ctx.globalAlpha = 1 - t * t
    for (let j = 0; j < 28; j++) {
      const angle = TAU * j / 28 + i
      const r = (j % 2 ? 82 : 56) * (1 - (1 - t) ** 3)
      const dx = Math.cos(angle) * r
      const dy = Math.sin(angle) * r
      const fall = 32 * t ** 2
      ctx.beginPath()
      ctx.moveTo(x + dx * .79, y + dy * .79 + fall * .8)
      ctx.lineTo(x + dx, y + dy + fall)
      ctx.stroke()
      glint(ctx, x + dx, y + dy + fall, 3.2)
    }
  }
  ctx.restore()
}

export function drawFeedback(ctx, S) {
  if (!S.toasts.length) return
  const { cx, cy, w, h, hangLength, toyWidth, gaugeBottom } = S.layout
  const { night } = S.environment
  // 以自然悬垂的最低点留空，挂签固定在竹蝉与速度提示之间。
  const bottom = cy + hangLength * .95 + toyWidth * .36
  const y = Math.min(bottom + 72, h - gaugeBottom - 94)
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const toast of S.toasts) {
    // The score already shows the combo. Keep this lane clear for event cues.
    if (toast.level === 'celebration' && S.combo) continue
    const size = (toast.big ? 24 : 20) + (w > h * 1.4 ? 3 : 0)
    const maxWidth = Math.min(w * .83 - 40, 510)
    ctx.globalAlpha = clamp(toast.life / 18, 0, 1)
    ctx.font = '600 ' + size + 'px ' + cueFont
    const width = Math.min(ctx.measureText(toast.text)?.width ?? size * toast.text.length, maxWidth) + 40
    const radius = size / 2 + 9
    const top = y - radius
    const right = cx + width / 2
    const paper = ctx.createLinearGradient(cx - width / 2, top, right, y + radius)
    paper.addColorStop(0, night ? '#17475df5' : '#fffff8f7')
    paper.addColorStop(1, night ? '#0b2f4cf0' : '#ecffffef')
    roundRect(ctx, cx - width / 2, top, width, radius * 2, [radius, 7, radius, radius])
    ctx.fillStyle = paper
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = night ? '#ffe9a970' : '#fffef0e0'
    ctx.stroke()

    const eye = right - 17
    const bead = ctx.createRadialGradient(eye - 2, top - 2, 0, eye, top, 5)
    bead.addColorStop(0, '#fffdea')
    bead.addColorStop(.4, '#ef6133')
    bead.addColorStop(1, '#872c19')
    ctx.beginPath()
    ctx.arc(eye, top, 5, 0, TAU)
    ctx.fillStyle = bead
    ctx.fill()

    ctx.fillStyle = toast.level === 'danger'
      ? (night ? '#ffcd83' : '#ba4929')
      : (night ? '#fff9e4' : '#134854')
    ctx.fillText(toast.text, cx, y + 1, maxWidth)
  }
  ctx.restore()
}
