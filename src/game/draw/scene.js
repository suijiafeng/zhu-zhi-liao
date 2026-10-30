import { stepRope } from './rope.js'
import { guideTurn } from '../physics.js'
import { clamp, visualRand } from '../utils.js'
import { drawBackground, drawScenery, stepScenery } from './scenery.js'
import { drawEventNPC, drawLeisureEcho } from './visitors.js'
import { drawSpeedGauge, drawCrowd, drawLeisureGauge } from './gauge.js'
import { drawToy, drawFlight, flightPosition } from './toy.js'
import { drawOrbit, drawFeedback, drawFireworks } from './effects.js'

export function drawFrame(ctx, S, illustrated = false) {
  const { w: W, h: H, cx: CX, cy: CY } = S.layout

  ctx.clearRect(0, 0, W, H)
  ctx.save()
  if (S.shake > 0 && !S.reducedMotion) {
    ctx.translate(S.shakeX || 0, S.shakeY || 0)
  }

  drawBackground(ctx, S, W, H, illustrated)
  drawScenery(ctx, S, W, H)
  drawFireworks(ctx, S)
  S.waves.forEach((wave) => {
    ctx.strokeStyle = `rgba(157,255,219,${clamp(wave.life / 40, 0, 1) * 0.16})`
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(CX, CY, wave.r, 0, Math.PI * 2)
    ctx.stroke()
  })
  if (S.flight > 0) drawFlight(ctx, S)
  else {
    if (!S.broken) drawOrbit(ctx, S)
    drawEventNPC(ctx, S)
    drawToy(ctx, S)
  }
  if (S.mode === 'leisure') {
    drawLeisureGauge(ctx, S, CX, H)
    drawLeisureEcho(ctx, S, W, H)
  } else {
    drawSpeedGauge(ctx, S, W, H, CX)
    drawCrowd(ctx, S, W, H)
  }

  if (S.flash > 0 && !S.reducedMotion) {
    ctx.fillStyle = `rgba(255,255,240,${clamp(S.flash * 0.55, 0, 0.7)})`
    ctx.fillRect(0, 0, W, H)
  }

  S.confetti.forEach((c) => {
    ctx.save()
    ctx.translate(c.x, c.y)
    ctx.rotate(c.rot)
    ctx.fillStyle = c.color
    ctx.fillRect(-3, -2, 6, 4)
    ctx.restore()
  })
  drawFeedback(ctx, S)

  ctx.restore()
}

export function stepScene(S) {
  const { w, h, orbitX, orbitY } = S.layout
  const rand = (a, b) => visualRand(S, a, b)
  S.shakeX = S.shake > 0 ? rand(-S.shake / 2, S.shake / 2) : 0
  S.shakeY = S.shake > 0 ? rand(-S.shake / 2, S.shake / 2) : 0
  stepScenery(S, w, h)
  if (S.flight > 0) {
    const { fx, fy } = flightPosition(S)
    S.trail.push({ x: fx + rand(-3, 3), y: fy + 10 + rand(-3, 3), life: 26 })
    S.trail.forEach(t => t.life--)
    S.trail = S.trail.filter(t => t.life > 0)
  } else if (S.broken <= 0) {
    // Keep the projected orbit centred even when the phone rotates.
    // A little angular drag makes acceleration and pinching visible.
    const phase = S.angle - S.speed * S.direction * .65
    if (!S.reducedMotion && !S.pinched && (S.practice || S.leisure?.guide || S.speed < .1)) {
      S.guideAngle += S.direction * guideTurn(S)
    }
    const x = Math.cos(phase) * orbitX
    const y = Math.sin(phase) * orbitY
    S.cicVX = x - S.cicX
    S.cicVY = y - S.cicY
    S.cicX = x
    S.cicY = y
  }
  stepRope(S)
  S.crowdFaces.forEach((f) => {
    if (f.wa > 0) f.wa--
    if (f.jump > 0) f.jump *= 0.85
  })
}
