import { SPIN_GAIN } from './constants.js'

export const STEP_MS = 1000 / 60
const MAX_STEPS = 6

// The simulation uses the original 60Hz units. A stalled page may catch up six
// ticks at most; it never fast-forwards a whole round on returning to the tab.
export function createClock(now, onSkip) {
  let elapsed = 0
  let cursor = now
  let previous = now
  return {
    reset(now) {
      previous = cursor = now
      elapsed = 0
    },
    advance(now, tick) {
      const delta = Math.max(0, now - previous)
      previous = now
      const bounded = Math.min(delta, MAX_STEPS * STEP_MS)
      cursor += delta - bounded
      if (delta > bounded) onSkip?.(cursor)
      elapsed += bounded
      while (elapsed + 1e-7 >= STEP_MS) {
        elapsed -= STEP_MS
        cursor += STEP_MS
        if (tick(cursor) === false) {
          elapsed = 0
          break
        }
      }
    },
  }
}

// WebKit can timestamp native pointer events against a different epoch
// from requestAnimationFrame. Rebase the whole batch, preserving its spacing.
export function sampleTime(timestamp, latest, now) {
  if (!Number.isFinite(timestamp) || !Number.isFinite(latest)) return now
  if (latest <= now && latest >= 0) return Math.min(timestamp, now)
  const age = Math.max(0, latest - timestamp)
  return Math.max(0, now - age)
}

function spinDelta(S, angle) {
  let delta = 0
  if (S.lastPtrAngle !== null) {
    delta = angle - S.lastPtrAngle
    if (delta > Math.PI) delta -= 2 * Math.PI
    if (delta < -Math.PI) delta += 2 * Math.PI
    const direction = Math.sign(delta)
    if (!direction) return 0
    // Hold the last extremum through small reversals. A deliberate turn
    // still gets the whole arc, including the part inside this tolerance.
    const slop = Math.min(.12, 4 / S.lastPtrDistance)
    if (direction === -S.lastPtrDirection && Math.abs(delta) < slop) return 0
    S.lastPtrDirection = direction
  } else {
    S.lastPtrDirection = 0
  }
  S.lastPtrAngle = angle
  return delta
}

export function queueSpin(S, angle, timestamp, point) {
  // 径向拖动和经过圆心也要移动杆梢，但不计入有效转角。
  const delta = angle == null ? 0 : spinDelta(S, angle)
  if (point || delta) S.spinQueue.push({ timestamp, point, delta })
}

export function discardSkippedSpin(S, cutoff) {
  S.spinQueue = S.spinQueue.filter(sample => sample.timestamp > cutoff)
  if (!S.spinQueue.length) S.lastPtrAngle = null
}

export function consumeSpin(S, timestamp) {
  let count = 0
  let turn = 0
  while (count < S.spinQueue.length && S.spinQueue[count].timestamp <= timestamp + 1e-7) {
    const { delta, point } = S.spinQueue[count]
    if (point && S.ptrActive) S.hand.point = point
    if (delta && !S.broken && !S.flight) {
      // Keep momentum through mid-spin corrections, even if the hand reverses.
      if (S.speed < .035) S.direction = Math.sign(delta)
      S.speed += Math.abs(delta) * SPIN_GAIN
      turn += Math.abs(delta)
    }
    count++
  }
  if (count) S.spinQueue.splice(0, count)
  if (S.hand) S.hand.turn = S.ptrActive ? S.hand.turn * .65 + Math.min(turn, .18) * .35 : 0
}

// The smallest intentional circle has a radius of 16 design units.
// Keep the noise filter independent of screen aspect ratio and orbit art.
const DEAD_ZONE = 15.6

// Only the finger/mouse that began the spin controls it. Very close to
// the pivot, tiny coordinate noise produces huge angular changes.
// Sparse samples can jump across the whole dead zone on a straight swipe.
// As seen from the pivot, the two tangent angles delimit chords that stay
// outside it. Only check large turns, leaving small circles at its rim intact.
function skipsAcrossPivot(previousAngle, previousDistance, point, deadZone) {
  const delta = Math.abs(point.angle - previousAngle)
  const turn = Math.min(delta, 2 * Math.PI - delta)
  return turn > Math.PI / 2 &&
    turn > Math.acos(deadZone / previousDistance) + Math.acos(deadZone / point.distance)
}

export function beginSpinPointer(S, id, point) {
  if (S.spinPointerId != null) return false
  S.spinPointerId = id
  S.ptrActive = true
  S.hand ??= { x: 0, y: 0, turn: 0, hold: 0 }
  S.hand.point = point
  S.lastPtrDirection = 0
  S.lastPtrDistance = point.distance
  S.lastPtrAngle = point.distance >= DEAD_ZONE ? point.angle : null
  return true
}

export function moveSpinPointer(S, id, point, timestamp) {
  if (S.spinPointerId !== id) return
  const blocked = S.broken || S.flight || point.distance < DEAD_ZONE
  if (blocked || (S.lastPtrAngle !== null && skipsAcrossPivot(S.lastPtrAngle, S.lastPtrDistance, point, DEAD_ZONE))) {
    S.lastPtrAngle = null
  }
  S.lastPtrDistance = point.distance
  queueSpin(S, blocked ? null : point.angle, timestamp, point)
}

export function endSpinPointer(S, id) {
  if (S.spinPointerId !== id) return false
  S.spinPointerId = null
  S.ptrActive = false
  S.hand.point = null
  S.hand.turn = 0
  S.lastPtrAngle = null
  return true
}
