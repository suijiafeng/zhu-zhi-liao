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

// Only the finger/mouse that began the spin controls it. Very close to
// the pivot, tiny coordinate noise produces huge angular changes.
export function beginSpinPointer(S, id, point) {
  if (S.spinPointerId != null) return false
  S.spinPointerId = id
  S.ptrActive = true
  S.lastPtrAngle = point.distance >= S.layout.radius * .13 ? point.angle : null
  return true
}

export function moveSpinPointer(S, id, point, timestamp) {
  if (S.spinPointerId !== id) return
  if (S.broken || S.flight || point.distance < S.layout.radius * .13) {
    S.lastPtrAngle = null
    return
  }
  queueSpin(S, point.angle, timestamp)
}

export function endSpinPointer(S, id) {
  if (S.spinPointerId !== id) return false
  S.spinPointerId = null
  S.ptrActive = false
  S.lastPtrAngle = null
  return true
}
