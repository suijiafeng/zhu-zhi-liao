import { BEAT_TICKS, FLIGHT_TICKS } from '../constants.js'
import { inZone } from '../physics.js'
import { drawCicada } from './cicada.js'
import { roundRect } from './paths.js'
import { ropePoints, ropeBead, toyPose } from './rope.js'

const TAU = Math.PI * 2

// Draw in the handle's local coordinates, leaving the shaft and string clear.
function eyeletBeat(ctx, S) {
  if ((S.mode !== 'classic' && S.mode !== 'endless') || S.broken || S.flight) return

  if (S.inZoneFrames > 0) {
    const sweep = S.direction * TAU * 2 / 3
    const start = -Math.PI / 2 - sweep / 2
    ctx.beginPath()
    ctx.arc(0, -8, 13, start, start + sweep * S.inZoneFrames / BEAT_TICKS, sweep < 0)
    ctx.lineCap = 'round'
    ctx.globalAlpha = inZone(S) ? 1 : .48
    ctx.strokeStyle = '#064833'
    ctx.lineWidth = 4.5
    ctx.stroke()
    ctx.strokeStyle = '#83ffbf'
    ctx.lineWidth = 2.5
    ctx.stroke()
  }

  // Light the brass itself on the same beat as the spectators' reaction.
  const last = S.notes.at(-1)
  if (S.combo && !S.reducedMotion && last?.life > 37) {
    ctx.beginPath()
    ctx.arc(0, -8, 6, 0, TAU)
    ctx.globalAlpha = (last.life - 37) / 13
    ctx.strokeStyle = '#fffdd6'
    ctx.lineWidth = 4
    ctx.shadowOffsetY = 0
    ctx.shadowColor = '#ffb318'
    ctx.shadowBlur = 7
    ctx.stroke()
  }
}

function bamboo(ctx, S) {
  ctx.save()
  ctx.rotate(.35)
  const length = Math.min(335, (S.layout.h - S.layout.cy) * .78)
  const gold = ctx.createLinearGradient(-8, 0, 8, 0)
  ;['#702b07', '#d6820f', '#fff2a2', '#ffc642', '#db8415', '#914608', '#ffe277']
    .forEach((color, i) => gold.addColorStop(i / 6, color))
  ctx.shadowOffsetY = 2
  ctx.shadowBlur = 4
  ctx.shadowColor = '#2a0c05aa'
  ctx.fillStyle = gold
  ctx.strokeStyle = '#70300c'
  ctx.lineWidth = 1.3
  ctx.beginPath()
  ctx.moveTo(-4.5, -8)
  ctx.lineTo(-8, length)
  ctx.quadraticCurveTo(0, length + 6, 8, length)
  ctx.lineTo(4.5, -8)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.shadowColor = 'transparent'
  for (let y = 66; y < length - 9; y += 62) {
    const r = 6.4 + 3 * y / length
    roundRect(ctx, -r, y, r * 2, 5.5, 2)
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle = '#fff294'
    ctx.beginPath()
    ctx.moveTo(-r, y + 1)
    ctx.quadraticCurveTo(0, y - 1.5, r, y + 1)
    ctx.stroke()
    ctx.strokeStyle = '#70300c'
  }

  const red = ctx.createLinearGradient(-7, 0, 7, 0)
  red.addColorStop(0, '#ab1c09')
  red.addColorStop(.36, '#ff7946')
  red.addColorStop(.6, '#de250b')
  red.addColorStop(1, '#740606')
  ctx.fillStyle = red
  for (let i = 0; i < 6; i++) {
    roundRect(ctx, -6.6, 8 + i * 3.65, 13.2, 4, 2)
    ctx.fill()
    ctx.stroke()
  }
  roundRect(ctx, -8, length - 22, 16, 23, 4)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, -8, 6, 0, TAU)
  ctx.strokeStyle = '#653110'
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.strokeStyle = gold
  ctx.lineWidth = 4.5
  ctx.stroke()
  ctx.strokeStyle = '#fffad1'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, -8, 7.5, Math.PI, 1.95 * Math.PI)
  ctx.stroke()
  eyeletBeat(ctx, S)
  ctx.restore()
}

function drawString(ctx, S) {
  const points = ropePoints(S)
  const snapped = S.broken > 0
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  for (let i = 0; i < (snapped ? 14 : points.length); i++) {
    const { x, y } = points[i]
    const fall = snapped ? (1 - S.broken / 70) * (i / 13) ** 2 * 40 : 0
    if (i) ctx.lineTo(x, y + fall)
    else ctx.moveTo(x, y)
  }
  ctx.strokeStyle = S.tension > .15 ? '#bd240d' : '#a84e0e'
  ctx.lineWidth = 3.7
  ctx.stroke()
  ctx.strokeStyle = S.pinched ? '#7cdcce' : S.tension > .15 ? '#ff8e33' : '#ffcb48'
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.strokeStyle = '#fffbe1'
  ctx.lineWidth = 1.2
  ctx.stroke()

  if (!snapped) {
    for (const u of [.35, .71]) {
      const p = ropeBead(points, u)
      const r = (6.1 - u) * (1 + p.z * .12)
      const g = ctx.createRadialGradient(p.x - r * .37, p.y - r * .45, .3, p.x, p.y, r)
      g.addColorStop(0, '#fff6ba')
      g.addColorStop(.25, '#ff571a')
      g.addColorStop(.7, '#d51602')
      g.addColorStop(1, '#880c00')
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, TAU)
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = '#ffb44d'
      ctx.lineWidth = 1
      ctx.stroke()
    }
    if (S.pinched) {
      const { x, y } = ropeBead(points, .2)
      ctx.fillStyle = '#ffdaa9'
      ctx.strokeStyle = '#8b410d'
      for (const offset of [-4, 4]) {
        ctx.beginPath()
        ctx.arc(x + offset, y + offset, 6, 0, TAU)
        ctx.fill()
        ctx.stroke()
      }
    }
  }
  ctx.restore()
}

export function drawToy(ctx, S) {
  const { cx, cy } = S.layout
  const pose = toyPose(S)
  ctx.save()
  ctx.translate(cx, cy)
  bamboo(ctx, S)
  drawString(ctx, S)
  if (S.broken > 0) {
    const t = 1 - S.broken / 70
    const drift = S.reducedMotion ? 0 : t
    const fx = S.cicX * (1 + drift * .5)
    const fy = S.cicY + drift ** 2 * 230
    drawCicada(ctx, S, fx, fy, pose.rotation + drift * 4, 1 - t, pose)
  } else {
    if (S.shield) {
      ctx.beginPath()
      ctx.ellipse(S.cicX, S.cicY, 35 * pose.scale, 24 * pose.scale, pose.rotation, 0, TAU)
      ctx.fillStyle = '#61ffde22'
      ctx.fill()
      ctx.strokeStyle = '#a6fff4'
      ctx.lineWidth = 1.8
      ctx.stroke()
    }
    drawCicada(ctx, S, S.cicX, S.cicY, pose.rotation, 1, pose)
  }
  ctx.restore()
}

// Fly a loop above the pivot and return to the release point.
export function flightPosition(S) {
  const { cx, cy, orbitX, orbitY, h } = S.layout
  const p = 1 - S.flight / FLIGHT_TICKS
  const x = S.cicX + (Math.cos(S.angle) * orbitX - S.cicX) * p
  const y = S.cicY + (Math.sin(S.angle) * orbitY - S.cicY) * p
  const lift = Math.sin(p * Math.PI)
  const fx = cx + x * (1 - lift) + Math.sin(p * TAU * 1.55) * orbitX * lift
  const fy = cy + y * (1 - lift) - lift * (cy - h * .29)
  return { p, fx, fy }
}

export function drawFlight(ctx, S) {
  const { p, fx, fy } = flightPosition(S)
  ctx.save()
  ctx.translate(S.layout.cx, S.layout.cy)
  bamboo(ctx, S)
  ctx.restore()
  if (!S.reducedMotion) {
    for (const t of S.trail) {
      ctx.globalAlpha = t.life / 26
      ctx.fillStyle = t.life % 3 ? '#ffe28d' : '#88ffd8'
      ctx.beginPath()
      ctx.arc(t.x, t.y, 1 + t.life * .22, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  const pose = toyPose(S)
  pose.scale *= 1 + .28 * Math.sin(p * Math.PI)
  drawCicada(ctx, S, fx, fy, S.reducedMotion ? 0 : Math.sin(p * TAU) * .24, 1, pose)
}
