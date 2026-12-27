import { FEVER_TICKS, FLIGHT_TICKS } from '../constants.js'
import { GUIDE_FADE_TICKS } from '../modes/leisure.js'
import { breakThreshold, inZone } from '../physics.js'
import { clamp } from '../utils.js'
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

function chevrons(ctx, rx, ry, a) {
  ctx.save()
  ctx.translate(rx * Math.cos(a), ry * Math.sin(a))
  ctx.rotate(Math.atan2(ry * Math.cos(a), -rx * Math.sin(a)))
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

export function drawOrbit(ctx, S) {
  const { cx, cy, orbitX: rx, orbitY: ry } = S.layout
  const danger = S.speed > breakThreshold(S)
  const green = inZone(S) && !S.pinched
  const phase = Math.atan2(S.cicY / ry, S.cicX / rx)
  const tick = S.reducedMotion ? 0 : S.tick
  const aura = danger ? '#ff3d19' : green ? '#52ffb1' : '#ffab39'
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
  ctx.shadowBlur = 12
  ctx.lineWidth = 1.5
  ctx.strokeStyle = danger ? '#ff8a55' : '#ffdf95'
  ctx.stroke()
  ctx.shadowBlur = 6
  ctx.stroke()

  // The tail follows the direction of increasing angle even at high speeds.
  const span = .88 + Math.min(.38, S.speed) * 4
  for (let i = 0; i < 5; i++) {
    const offset = (i - 2) * 2.5
    const end = phase + i * .025
    const from = phase - span * (1 - Math.abs(i - 2) * .24)
    ctx.beginPath()
    ctx.ellipse(0, 0, rx + offset, ry + offset, 0, from, end)
    ctx.strokeStyle = i === 2 ? '#fffdeb' : i % 2 ? aura : '#ffce64'
    ctx.globalAlpha = i === 2 ? .95 : i % 2 ? .65 : .3
    ctx.lineWidth = i === 2 ? 3 : 2
    ctx.stroke()
  }
  ctx.globalAlpha = S.leisure ? S.leisure.guide / GUIDE_FADE_TICKS : S.speed < .05 ? 1 : .72
  const guide = !S.speed || S.leisure || S.practice
  const a = guide ? tick * .024 - Math.PI / 2 : -Math.PI / 2
  chevrons(ctx, rx, ry, a)
  chevrons(ctx, rx, ry, a + Math.PI)
  ctx.shadowBlur = 0
  // Bring the toy's wake to life as the string picks up speed.
  if (!S.reducedMotion && !S.pinched) {
    const sparks = S.speed > .05 ? 58 : 28
    for (let i = 0; i < sparks; i++) {
      const age = (i / sparks + tick * .017) % 1
      const t = phase - age * span
      const spread = (6 + age * 23) * Math.sin(i * 17.3)
      const x = Math.cos(t) * (rx + spread)
      const y = Math.sin(t) * (ry + spread)
      ctx.globalAlpha = 1 - age
      ctx.fillStyle = i % 3 ? '#fff1b1' : aura
      glint(ctx, x, y, 1.7 + (1 - age) * (i % 6))
    }
  }
  const count = S.reducedMotion ? 22 : S.fever ? 148 : 96
  for (let i = 0; i < count; i++) {
    const theta = i * 2.4 + tick * .003
    const flicker = .5 + .5 * Math.sin(i * 13.42 + tick * .092)
    const radius = 4 + 14 * flicker
    const x = Math.cos(theta) * rx + Math.cos(i * 73.1) * radius
    const y = Math.sin(theta) * ry + Math.sin(i * 29.4) * radius
    ctx.globalAlpha = .23 + flicker * .76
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
  const { cx, cy, w, h, orbitX, orbitY } = S.layout
  const portrait = h > w
  ctx.save()
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  if (S.combo && !S.flight && !S.broken) {
    ctx.save()
    const last = S.notes.at(-1)
    const pulse = !last || S.reducedMotion ? 1 : 1 + clamp((last.life - 38) / 75, 0, .15)
    const size = Math.min(.93, w / 880) * pulse
    ctx.translate(cx - orbitX * .55, cy - orbitY - (portrait ? 42 : 0))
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
      ctx.fillStyle = '#c8ffcb'
      ctx.strokeStyle = '#0f6546'
      ctx.shadowColor = '#22bb79'
      ctx.strokeText('+' + last.s, 0, 32)
      ctx.fillText('+' + last.s, 0, 32)
    }
    ctx.restore()
  }
  for (const toast of S.toasts) {
    // The glowing counter already shows the number. Keep this lane clear for event cues.
    if (toast.level === 'celebration' && S.combo) continue
    const y = portrait && h > 780 ? h * .185 : cy + orbitY + 42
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
