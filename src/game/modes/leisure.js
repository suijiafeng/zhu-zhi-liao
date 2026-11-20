// Quiet call-and-response: earn one reply through audible play, then
// actually leave a pause for the other cicada. Never reply while spinning.
const LISTEN_TICKS = 90
const LISTEN_DECAY = .25
const REPLY_TICKS = 100
const COOLDOWN_TICKS = 480
export const GUIDE_FADE_TICKS = 12

export function isLeisureSinging(S) {
  return !S.broken && !S.flight && !S.pinched && S.speed > .12
}

export function newLeisure() {
  return { steady: 0, armed: false, echo: 0, cooldown: 0, street: 0, guide: GUIDE_FADE_TICKS, reducedMotion: false }
}

export function stepLeisure(S, onReply) {
  const L = S.leisure
  const singing = isLeisureSinging(S)
  // Keep the circle through tentative swipes until the toy gives its first
  // singing cue. A completed gesture needs no further coaching this session.
  if (L.guide > 0 && (singing || L.guide < GUIDE_FADE_TICKS)) {
    L.guide = L.reducedMotion ? 0 : L.guide - 1
  }
  if (L.echo > 0) L.echo--
  if (L.cooldown > 0) L.cooldown--
  if (S.echoStop && singing) {
    S.echoStop()
    S.echoStop = null
    L.echo = 0
  }
  if (S.broken > 0) {
    L.steady = 0
    L.armed = false
    return
  }
  if (L.cooldown > 0) return
  if (L.armed) {
    if (!S.pinched && S.speed >= .075) return
    L.armed = false
    L.steady = 0
    L.echo = REPLY_TICKS
    L.cooldown = COOLDOWN_TICKS
    onReply()
  } else if (singing) {
    // Match the meter's singing threshold at any relaxed speed.
    L.steady = Math.min(LISTEN_TICKS, L.steady + 1)
    L.armed = L.steady >= LISTEN_TICKS
  } else {
    // Brief rests keep some credit; a longer rest clears it completely.
    L.steady = Math.max(0, L.steady - LISTEN_DECAY)
  }
}

export function pauseLeisure(S) {
  if (!S.leisure) return
  S.leisure.steady = 0
  S.leisure.armed = false
  S.leisure.echo = 0
  S.echoStop?.()
  S.echoStop = null
}

// The relaxed mode has a comfortable, soft upper speed. Fast childlike
// swipes still change the sound and motion, but never accumulate snap risk.
export function softenLeisureSpeed(S) {
  const limitStart = .34
  const headroom = .055
  if (S.speed > limitStart) S.speed = limitStart + headroom * (1 - Math.exp(-(S.speed - limitStart) / headroom))
}
