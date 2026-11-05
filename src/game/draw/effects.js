import { FEVER_TICKS, FLIGHT_TICKS } from '../constants.js'
import { GUIDE_FADE_TICKS, isLeisureSinging } from '../modes/leisure.js'
import { practicePinchReady } from '../modes/practice.js'
import { breakThreshold, inZone, isQuietForNap, isScaringCat } from '../physics.js'
import { clamp } from '../utils.js'
import { swingAxes } from '../swing.js'
import { orbitAxes } from '../orbit.js'
import { rodPose } from '../rod.js'
import { isNightScene } from './lighting.js'

const TAU = Math.PI * 2
const display = '"Kaiti SC", STKaiti, KaiTi, "Songti SC", serif'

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
  const { orbitX, orbitY } = orbitAxes(S)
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
  return inZone(S) ? '#52ffb1' : '#ffab39'
}

export function drawOrbit(ctx, S) {
  const { cx, cy } = S.layout
  const { orbitX: rx, orbitY: ry } = orbitAxes(S)
  const danger = S.speed > breakThreshold(S)
  const axes = swingAxes(S)
  const { dx, dy } = rodPose(S)
  const x = (S.cicX - dx) / axes.rx
  const y = (S.cicY - dy) / axes.ry
  const phase = Math.atan2(y, x)
  const tick = S.reducedMotion ? 0 : S.tick
  const aura = orbitColor(S, danger)
  const intensity = clamp(S.speed / .14, 0, 1) * (S.pinched ? .15 : 1)
  const night = isNightScene(S.mod)
  ctx.save()
  ctx.translate(cx, cy)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU)
  ctx.strokeStyle = night ? '#ffbd5155' : '#9a541677'
  ctx.lineWidth = 3.8
  ctx.stroke()
  ctx.shadowColor = aura
  ctx.shadowBlur = 3 + 8 * intensity
  ctx.lineWidth = 1.5
  ctx.strokeStyle = danger ? '#ff8a55' : S.pinched ? '#a4cfc9' : '#ffdf95'
  ctx.stroke()
  ctx.shadowBlur = 6
  ctx.stroke()

  // Draw the short arc behind the toy, whichever way it started.
  const radius = Math.hypot(x, y)
  const direction = Math.sign(S.swing?.rate || S.direction)
  const span = radius < .1 ? 0 : (.88 + Math.min(.38, S.speed) * 4) * intensity * axes.orbit
  for (let i = -1; i <= 1 && span > 0; i++) {
    const offset = i * 3
    const from = phase - direction * span * (i ? .78 : 1)
    ctx.beginPath()
    ctx.ellipse(dx, dy, axes.rx * radius + offset, axes.ry * radius + offset, 0, from, phase, direction < 0)
    ctx.strokeStyle = i ? aura : '#fffdeb'
    ctx.globalAlpha = intensity * (i ? .86 : .95)
    ctx.lineWidth = i ? 2.4 : 3
    ctx.stroke()
  }
  const guide = guideOpacity(S)
  if (guide > 0) {
    ctx.globalAlpha = guide
    const a = guidePhase(S)
    chevrons(ctx, rx, ry, a, S.direction)
    chevrons(ctx, rx, ry, a + Math.PI, S.direction)
  }
  ctx.shadowBlur = 0
  if (!S.reducedMotion && !S.pinched && span > 0) {
    const sparks = S.fever ? 36 : 18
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
  const count = S.reducedMotion || S.pinched || !intensity ? 0 : S.fever ? 72 : 24
  for (let i = 0; i < count; i++) {
    const theta = i * 2.4 + tick * .003
    const flicker = .5 + .5 * Math.sin(i * 13.42 + tick * .092)
    const radius = 4 + 14 * flicker
    const x = Math.cos(theta) * rx + Math.cos(i * 73.1) * radius
    const y = Math.sin(theta) * ry + Math.sin(i * 29.4) * radius
    ctx.globalAlpha = intensity * (.23 + flicker * .76)
    ctx.fillStyle = i % 4 ? '#ffedaa' : '#aefce2'
    if (i % 7) ctx.fillRect(x, y, 1.6, 1.6)
    else glint(ctx, x, y, 2 + 4 * flicker)
  }
  ctx.globalAlpha = 1
  for (const theta of [.27, .67, 2.74, 3.03]) {
    const t = theta + .055 * Math.sin(theta * 13 + tick * .05)
    ctx.save()
    ctx.translate((rx + 14) * Math.cos(t), (ry + 15) * Math.sin(t))
    ctx.rotate(t > 2 ? .8 : -.65)
    ctx.beginPath()
    ctx.moveTo(-12, 0)
    ctx.quadraticCurveTo(1, -6, 12, 0)
    ctx.quadraticCurveTo(-2, 5, -12, 0)
    ctx.fillStyle = night ? '#a0d34b' : '#649827'
    ctx.fill()
    ctx.strokeStyle = '#fff99f'
    ctx.lineWidth = .85
    ctx.stroke()
    ctx.restore()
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
  const { cx, cy, w, h, orbitX, orbitY, toyWidth } = S.layout
  ctx.save()
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  if (S.combo && !S.flight && !S.broken) {
    ctx.save()
    const last = S.notes.at(-1)
    const beat = last && !S.reducedMotion ? clamp((last.life - 37) / 13, 0, 1) : 0
    const pulse = 1 + .12 * beat
    const size = Math.min(.78, w / 900) * pulse
    // Put the count to the left of a wide orbit, above a narrow one.
    const wide = w / h >= 1.4
    const x = wide ? Math.max(135, cx - orbitX - toyWidth * .7) : w * .23
    const y = cy - orbitY - (wide ? 24 : h > w ? 60 : 36)
    ctx.translate(x, y)
    ctx.scale(size, size)
    ctx.rotate(-.09)
    ctx.shadowBlur = 14
    ctx.shadowColor = '#ff7f00'
    ctx.textAlign = 'right'
    ctx.strokeStyle = '#b64a0a'
    ctx.lineWidth = 5
    ctx.font = 'italic bold 78px Georgia, serif'
    ctx.strokeText(S.combo, -10, 17)
    ctx.fillStyle = '#ffdb47'
    ctx.strokeStyle = '#fff8be'
    ctx.lineWidth = 2
    ctx.strokeText(S.combo, -10, 17)
    ctx.fillText(S.combo, -10, 17)
    ctx.textAlign = 'left'
    ctx.font = 'bold 46px ' + display
    ctx.strokeStyle = '#bf4b0a'
    ctx.lineWidth = 4
    ctx.strokeText('连击', -3, 0)
    ctx.fillStyle = '#fff4ac'
    ctx.fillText('连击', -3, 0)
    if (last) {
      ctx.font = 'italic bold 32px Georgia, serif'
      ctx.fillStyle = beat > 0 ? '#fffbd6' : '#c8ffcb'
      ctx.strokeStyle = '#0f6546'
      ctx.shadowColor = '#22bb79'
      ctx.shadowBlur = 3 + beat * 12
      ctx.strokeText('+' + last.s, 0, 32)
      ctx.fillText('+' + last.s, 0, 32)
    }
    ctx.restore()
  }
  for (const toast of S.toasts) {
    // The glowing counter already shows the number. Keep this lane clear for event cues.
    if (toast.level === 'celebration' && S.combo) continue
    const y = cy + orbitY + clamp((h - 220 - cy - orbitY) / 2, 40, 92)
    const maxWidth = Math.min(w * .83, 510)
    ctx.globalAlpha = clamp(toast.life / 18, 0, 1)
    ctx.font = 'bold ' + (toast.big ? 24 : 20) + 'px ' + display
    ctx.lineWidth = 5
    ctx.strokeStyle = toast.level === 'danger' ? '#8c2108' : '#123226'
    ctx.fillStyle = toast.big ? '#fff0a7' : '#fffdf2'
    ctx.strokeText(toast.text, cx, y, maxWidth)
    ctx.fillText(toast.text, cx, y, maxWidth)
  }
  ctx.restore()
}
