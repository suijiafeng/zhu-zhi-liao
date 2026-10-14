export function requiresMotionPermission(Motion = globalThis.DeviceMotionEvent) {
  return typeof Motion?.requestPermission === 'function'
}

export function hasTouchInput(env = globalThis) {
  return (env.navigator?.maxTouchPoints || 0) > 0 || !!env.matchMedia?.('(any-pointer: coarse)')?.matches
}

// One in-memory permission choice for the entire app, not one per round.
// Calling the returned request is the only place that invokes the browser API.
export function createMotionPermissionRequest(onChange, getMotion = () => globalThis.DeviceMotionEvent) {
  let status = 'idle'
  return async () => {
    const Motion = getMotion()
    if (!requiresMotionPermission(Motion) || status === 'pending' || status === 'granted') return status
    status = 'pending'
    onChange(status)
    try {
      status = await Motion.requestPermission() === 'granted' ? 'granted' : 'denied'
    } catch {
      status = 'denied'
    }
    onChange(status)
    return status
  }
}

export function motionEnabled(permission, Motion = globalThis.DeviceMotionEvent) {
  return !requiresMotionPermission(Motion) || permission === 'granted'
}

export function canShakeToFly(S, phase, hidden) {
  return !hidden && phase === 'playing' && S.mode !== 'leisure' &&
    (S.mode !== 'practice' || S.practice?.step === 4) &&
    S.flyCharge >= 100 && !S.flight && !S.broken
}
