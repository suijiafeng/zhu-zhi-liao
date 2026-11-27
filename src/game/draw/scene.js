import { stepRope } from './rope.js'
import { stepSwing } from '../swing.js'
import { guideTurn } from '../physics.js'
import { clamp, visualRand } from '../utils.js'
import { drawBackground, drawScenery, stepScenery } from './scenery.js'
import { drawEventNPC, drawLeisureEcho } from './visitors.js'
import { drawShadowWall } from './shadowWall.js'
import { drawSpeedGauge, drawLeisureGauge } from './gauge.js'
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
  drawScenery(ctx, S, illustrated)
  if (S.leisure) drawShadowWall(ctx, S)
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
    const cat = S.event?.type === 'cat' || S.catStrike
    if (!cat) drawEventNPC(ctx, S)
    drawToy(ctx, S)
    if (cat) drawEventNPC(ctx, S)
  }
  if (S.mode === 'leisure') {
    drawLeisureGauge(ctx, S, CX, H)
    drawLeisureEcho(ctx, S, W, H)
  } else {
    drawSpeedGauge(ctx, S, H, CX)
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
  const { w, h } = S.layout
  const rand = (a, b) => visualRand(S, a, b)
  S.shakeX = S.shake > 0 ? rand(-S.shake / 2, S.shake / 2) : 0
  S.shakeY = S.shake > 0 ? rand(-S.shake / 2, S.shake / 2) : 0
  stepScenery(S, w, h)
  stepSwing(S)
  const flight = S.flight > 0 ? flightPosition(S) : null
  if (flight) {
    const { fx, fy } = flight
    S.trail.push({ x: fx + rand(-3, 3), y: fy + 10 + rand(-3, 3), life: 26 })
    S.trail.forEach(t => t.life--)
    S.trail = S.trail.filter(t => t.life > 0)
  } else if (!S.broken && !S.reducedMotion && !S.pinched && (S.practice || S.leisure?.guide || S.speed < .1)) {
    S.guideAngle += S.direction * guideTurn(S)
  }
  stepRope(S, S.caughtAt ? flight : null)
  S.crowdFaces.forEach((f) => {
    if (f.wa > 0) f.wa--
    if (f.jump > 0) f.jump *= 0.85
  })
}
