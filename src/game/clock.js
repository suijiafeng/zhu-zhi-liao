export const STEP_MS = 1000 / 60
const MAX_STEPS = 6

// The simulation uses the original 60Hz units. A stalled page may catch up six
// ticks at most; it never fast-forwards a whole round on returning to the tab.
export function createClock(now) {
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

export function queueSpin(S, angle, timestamp) {
  if (S.lastPtrAngle !== null) {
    let delta = angle - S.lastPtrAngle
    if (delta > Math.PI) delta -= 2 * Math.PI
    if (delta < -Math.PI) delta += 2 * Math.PI
    S.spinQueue.push({ timestamp, gain: Math.abs(delta) * 0.09 })
  }
  S.lastPtrAngle = angle
}

export function consumeSpin(S, timestamp) {
  let count = 0
  while (count < S.spinQueue.length && S.spinQueue[count].timestamp <= timestamp + 1e-7) {
    if (!S.broken && !S.flight) S.speed += S.spinQueue[count].gain
    count++
  }
  if (count) S.spinQueue.splice(0, count)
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
  S.lastPtrDistance = point.distance
  S.lastPtrAngle = point.distance >= DEAD_ZONE ? point.angle : null
  return true
}

export function moveSpinPointer(S, id, point, timestamp) {
  if (S.spinPointerId !== id) return
  if (S.broken || S.flight || point.distance < DEAD_ZONE) {
    S.lastPtrAngle = null
    return
  }
  if (S.lastPtrAngle !== null && skipsAcrossPivot(S.lastPtrAngle, S.lastPtrDistance, point, DEAD_ZONE)) {
    S.lastPtrAngle = null
  }
  S.lastPtrDistance = point.distance
  queueSpin(S, point.angle, timestamp)
}

export function endSpinPointer(S, id) {
  if (S.spinPointerId !== id) return false
  S.spinPointerId = null
  S.ptrActive = false
  S.lastPtrAngle = null
  return true
}
