import { FLIGHT_TICKS } from '../constants.js'
import { swingAxes } from '../swing.js'
import { orbitAxes } from '../orbit.js'
import { rodPose } from '../rod.js'
import { drawCicada } from './cicada.js'
import { drawBamboo } from './bamboo.js'
import { ropePoints, ropeBead, toyPose } from './rope.js'

const TAU = Math.PI * 2

function drawString(ctx, S, pose) {
  const points = ropePoints(S, pose)
  const snapped = S.broken > 0
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  for (let i = 0; i < points.length; i++) {
    const { x, y } = points[i]
    if (i) ctx.lineTo(x, y)
    else ctx.moveTo(x, y)
  }
  const tight = S.tension > .15
  ctx.strokeStyle = tight ? '#96210d' : '#593013'
  ctx.lineWidth = 4.5
  ctx.stroke()
  ctx.strokeStyle = S.pinched ? '#7cdcce' : tight ? '#ff832b' : '#e9b869'
  ctx.lineWidth = 3.1
  ctx.stroke()
  ctx.strokeStyle = tight ? '#ffdc89' : '#fff4d1'
  ctx.lineWidth = 1.4
  ctx.stroke()

  // 按弧长排布斜向捻纹，随棉线一起弯曲。
  ctx.beginPath()
  let at = 3
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const len = b.length - a.length
    if (len < .001) continue
    const dx = (b.x - a.x) / len
    const dy = (b.y - a.y) / len
    for (; at < b.length; at += 5) {
      const x = a.x + (at - a.length) * dx
      const y = a.y + (at - a.length) * dy
      ctx.moveTo(x - dx - 1.4 * dy, y - dy + 1.4 * dx)
      ctx.lineTo(x + dx + 1.4 * dy, y + dy - 1.4 * dx)
    }
  }
  ctx.strokeStyle = '#71381185'
  ctx.lineWidth = .9
  ctx.stroke()

  if (!snapped) {
    for (const u of [.35, .71]) {
      const p = ropeBead(points, u)
      const r = (6.7 - u) * (1 + p.z * .12)
      const g = ctx.createRadialGradient(p.x - r * .37, p.y - r * .45, .3, p.x, p.y, r)
      g.addColorStop(0, '#fff2bc')
      g.addColorStop(.32, '#ff601e')
      g.addColorStop(.72, '#bc1609')
      g.addColorStop(1, '#590e06')
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, TAU)
      ctx.fillStyle = g
      ctx.fill()
      ctx.strokeStyle = '#ffb44d'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(p.x - r * .35, p.y - r * .48, r * .31, r * .16, -.65, 0, TAU)
      ctx.fillStyle = '#fff7de'
      ctx.fill()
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

function drawFastening(ctx, pose) {
  ctx.save()
  ctx.translate(pose.tie.x, pose.tie.y)
  ctx.rotate(pose.rotation)
  ctx.scale(pose.scale, pose.scale * pose.pitch)
  // 红线束在竹筒上，铜眼中心就是棉线的末端。
  ctx.lineCap = 'round'
  for (const u of [-.9, .9]) {
    ctx.beginPath()
    ctx.moveTo(u - .5, -1)
    ctx.quadraticCurveTo(u - 1, 2, u + 1.5, 4.2)
    ctx.lineWidth = 1.45
    ctx.strokeStyle = '#a32e11'
    ctx.stroke()
    ctx.lineWidth = .45
    ctx.strokeStyle = '#f78b46'
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(0, 0, 2.15, 0, TAU)
  ctx.fillStyle = '#542909'
  ctx.fill()
  ctx.lineWidth = .9
  ctx.strokeStyle = '#edab48'
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, 2.1, Math.PI, Math.PI * 1.6)
  ctx.strokeStyle = '#fff2b9'
  ctx.stroke()
  ctx.restore()
}

function drawBody(ctx, S, pose, attached) {
  // 绳子从翅根一侧过来时压在纸翅上方，从头部一侧过来时绕到背后。
  const { eye } = rodPose(S)
  const along = (eye.x - pose.tie.x) * Math.cos(pose.rotation) +
    (eye.y - pose.tie.y) * Math.sin(pose.rotation)
  if (S.broken || (attached && along > 0)) drawString(ctx, S, pose)
  const opacity = S.broken ? S.broken / 70 : 1
  drawCicada(ctx, S, pose.x, pose.y, pose.rotation, opacity, pose)
  if (attached && along <= 0) drawString(ctx, S, pose)
  ctx.save()
  ctx.globalAlpha = opacity
  drawFastening(ctx, pose)
  ctx.restore()
}

export function drawToy(ctx, S) {
  const { cx, cy } = S.layout
  const pose = toyPose(S)
  ctx.save()
  ctx.translate(cx, cy)
  drawBamboo(ctx, S)
  if (!S.broken && S.shield) {
    ctx.beginPath()
    ctx.ellipse(pose.x, pose.y, 35 * pose.scale, 24 * pose.scale, pose.rotation, 0, TAU)
    ctx.fillStyle = '#61ffde22'
    ctx.fill()
    ctx.strokeStyle = '#a6fff4'
    ctx.lineWidth = 1.8
    ctx.stroke()
  }
  drawBody(ctx, S, pose, !S.broken)
  ctx.restore()
}

// Fly a loop above the pivot and return to the release point.
export function flightPosition(S) {
  const { cx, cy, h } = S.layout
  const { orbitX, orbitY } = orbitAxes(S)
  const p = 1 - S.flight / FLIGHT_TICKS
  // 离手后的角速度逐步衰减。在轨道平面先旋转再投影，保证转屏前后连续。
  const rate = S.reducedMotion ? 0 : S.swing?.rate ?? 0
  const drift = rate * 5 * (1 - Math.exp(-p * FLIGHT_TICKS / 5))
  const { rx, ry } = swingAxes(S)
  const dx = S.cicX * Math.cos(drift) - S.cicY * (rx / ry) * Math.sin(drift)
  const dy = S.cicY * Math.cos(drift) + S.cicX * (ry / rx) * Math.sin(drift)
  const x = dx + (Math.cos(S.angle) * orbitX - dx) * p
  const y = dy + (Math.sin(S.angle) * orbitY - dy) * p
  const lift = Math.sin(p * Math.PI)
  const fx = cx + x * (1 - lift) + S.direction * Math.sin(p * TAU * 1.55) * orbitX * lift
  const fy = cy + y * (1 - lift) - lift * (cy - h * .29)
  return { p, fx, fy }
}

export function drawFlight(ctx, S) {
  const flight = flightPosition(S)
  const pose = toyPose(S, flight)
  ctx.save()
  ctx.translate(S.layout.cx, S.layout.cy)
  drawBamboo(ctx, S)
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
  ctx.save()
  ctx.translate(S.layout.cx, S.layout.cy)
  drawBody(ctx, S, pose, !!S.caughtAt)
  ctx.restore()
}
