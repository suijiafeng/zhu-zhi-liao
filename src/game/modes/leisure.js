// Quiet call-and-response: earn one reply by playing steadily, then
// actually leave a pause for the other cicada. Never reply while spinning.
const LISTEN_TICKS = 90
const REPLY_TICKS = 100
const COOLDOWN_TICKS = 480
export const GUIDE_FADE_TICKS = 12

export function newLeisure() {
  return { steady: 0, armed: false, echo: 0, cooldown: 0, guide: GUIDE_FADE_TICKS, reducedMotion: false }
}

export function stepLeisure(S, onReply) {
  const L = S.leisure
  // A tap isn't a spin. Once effective motion begins, finish fading even
  // after the player slows down; a fresh session starts with the hint again.
  if (L.guide > 0 && (S.speed >= .018 || L.guide < GUIDE_FADE_TICKS)) {
    L.guide = L.reducedMotion ? 0 : L.guide - 1
  }
  if (L.echo > 0) L.echo--
  if (L.cooldown > 0) L.cooldown--
  if (S.broken > 0) {
    L.steady = 0
    L.armed = false
    return
  }
  if (L.cooldown > 0) return
  if (L.armed && (S.pinched || S.speed < .075)) {
    L.armed = false
    L.steady = 0
    L.echo = REPLY_TICKS
    L.cooldown = COOLDOWN_TICKS
    onReply()
  } else if (!S.pinched && S.speed >= .12 && S.speed <= .32) {
    L.steady++
    if (L.steady >= LISTEN_TICKS) L.armed = true
  } else if (!L.armed || S.speed > .36) {
    L.steady = 0
    L.armed = false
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
