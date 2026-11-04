import { clamp } from '../utils.js'

// The string is purely visual. Its sag and sideways lag are integrated on
// the 60 Hz simulation clock, not by the canvas renderer.
export const HANDLE_TIE = { x: 8 * Math.sin(0.35), y: -8 * Math.cos(0.35) }
export const BODY_TIE = { x: 4, y: 13 }

export function toyPose(S, flight) {
  const depth = Math.sin(S.angle)
  const lift = flight ? 1 + .28 * Math.sin(flight.p * Math.PI) : 1
  const scale = S.layout.toyWidth / 64 * (1 + depth * .10) * lift
  const pitch = 1 + depth * .04
  const rotation = S.reducedMotion ? 0 : flight ? Math.sin(flight.p * Math.PI * 2) * .24
    : clamp(S.cicVY / S.layout.orbitY, -.24, .24) - depth * .06
  const cx = flight ? flight.fx - S.layout.cx : S.cicX
  const cy = flight ? flight.fy - S.layout.cy : S.cicY
  const x = BODY_TIE.x * scale
  const y = BODY_TIE.y * scale * pitch
  return {
    depth, scale, pitch, rotation,
    tie: {
      x: cx + x * Math.cos(rotation) - y * Math.sin(rotation),
      y: cy + x * Math.sin(rotation) + y * Math.cos(rotation),
    },
  }
}

export function stepRope(S) {
  if (S.flight > 0) {
    S.rope = null
    return
  }
  if (S.broken > 0) return
  const taut = clamp(S.speed / .34, 0, 1)
  const ease = taut * taut * (3 - 2 * taut)
  const targetSag = 3 + (1 - ease) * 34
  const pose = toyPose(S)
  const dx = pose.tie.x - HANDLE_TIE.x
  const dy = pose.tie.y - HANDLE_TIE.y
  const dist = Math.max(1, Math.hypot(dx, dy))
  const transverseSpeed = (S.cicVX * -dy + S.cicVY * dx) / dist
  const targetLag = clamp(-transverseSpeed * (.95 - .87 * ease), -16, 16)
  if (!S.rope) S.rope = { sag: targetSag, sagV: 0, lag: targetLag, lagV: 0 }
  const r = S.rope
  // The delayed response supplies the little trailing motion as tension
  // changes. Gravity points down on screen; inertia bends across the chord.
  r.sagV = (r.sagV + (targetSag - r.sag) * .14) * .77
  r.lagV = (r.lagV + (targetLag - r.lag) * .24) * .72
  r.sag = clamp(r.sag + r.sagV, 0, 45)
  r.lag = clamp(r.lag + r.lagV, -20, 20)
}

// Curve samples have a shared projected position/depth. Beads are placed
// along cumulative arc length, so they cannot separate from the string.
export function ropePoints(S, pose = toyPose(S)) {
  const dx = pose.tie.x - HANDLE_TIE.x
  const dy = pose.tie.y - HANDLE_TIE.y
  const dist = Math.max(1, Math.hypot(dx, dy))
  const nx = -dy / dist, ny = dx / dist
  const sag = S.rope?.sag ?? 37
  const lag = S.rope?.lag ?? 0
  const points = []
  let length = 0
  for (let i = 0; i <= 32; i++) {
    const t = i / 32
    const bow = 4 * t * (1 - t)
    const wave = bow * (.64 + .72 * t)
    const x = HANDLE_TIE.x + dx * t + nx * lag * wave
    const y = HANDLE_TIE.y + dy * t + sag * bow + ny * lag * wave
    const z = pose.depth * t + lag * .014 * Math.sin(Math.PI * t)
    if (i) length += Math.hypot(x - points[i - 1].x, y - points[i - 1].y)
    points.push({ x, y, z, length })
  }
  return points
}

export function ropeBead(points, fraction) {
  const length = points.at(-1).length * fraction
  const end = points.findIndex(p => p.length >= length)
  if (end <= 0) return points[0]
  const a = points[end - 1], b = points[end]
  const t = (length - a.length) / Math.max(1e-8, b.length - a.length)
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }
}
