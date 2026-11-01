import { inZone } from '../physics.js'
import { clamp } from '../utils.js'
import { sndCombo, sndCrowdWa } from '../../audio/sfx.js'

export const PRACTICE_STEPS = [
  '按住画面，绕竹棒画圈',
  '在绿区保持 2 秒',
  '甩进橙区',
  '掐线消音',
  '蓄力放飞',
]

export function newPractice() {
  return { step: 0, steady: 0, faster: false, launched: false, reducedMotion: false }
}

export function practicePinchReady(S) {
  return !S.broken && S.speed > .035
}

export function practiceHud(S) {
  const p = S.practice
  const step = Math.min(p.step, PRACTICE_STEPS.length - 1)
  const launched = p.launched || S.flight > 0
  const progress = step === 0 ? clamp(p.steady / 12, 0, 1)
    : step === 1 ? clamp(p.steady / 120, 0, 1)
    : step === 2 ? p.faster ? clamp(.55 + p.steady / 40, 0, 1) : clamp((S.speed - .26) / .08, 0, .5)
    : step === 3 ? clamp(p.steady / 16, 0, 1)
    : launched ? 1 : clamp(S.flyCharge / 100, 0, 1)
  return {
    mode: 'practice', step, progress, faster: p.faster,
    pinchReady: step === 3 && practicePinchReady(S),
    pinched: step === 3 && S.pinched,
    fly: step === 4 && S.flyCharge >= 100 && !S.flight && !S.broken,
    launched,
  }
}

// Teaching is independent from all three regular game modes: no score,
// countdown, random events, stamps, or changes to challenge difficulty.
export function stepPractice(S) {
  const p = S.practice
  const green = inZone(S) && !S.pinched && !S.broken
  if (S.broken > 0) {
    p.steady = 0
    return false
  }
  const next = () => {
    p.step++
    p.steady = 0
  }
  if (p.step === 0) {
    p.steady = S.speed >= .035 && !S.pinched ? p.steady + 1 : 0
    if (p.steady >= 12) next()
  } else if (p.step === 1) {
    p.steady = green ? p.steady + 1 : 0
    if (green) S.crowd = clamp(S.crowd + .35, 0, 100)
    if (p.steady > 0 && p.steady % 30 === 0) {
      const f = S.crowdFaces[Math.floor(p.steady / 30) % S.crowdFaces.length]
      f.wa = 24
      f.jump = 9
      sndCombo(p.steady / 30)
    }
    if (p.steady >= 120) { sndCrowdWa(); next() }
  } else if (p.step === 2) {
    if (S.speed > S.zone.hi + .035) p.faster = true
    if (p.faster) {
      p.steady = green ? p.steady + 1 : 0
      if (p.steady >= 18) next()
    }
  } else if (p.step === 3) {
    p.steady = S.pinched && practicePinchReady(S) ? p.steady + 1 : 0
    if (p.steady >= 16) next()
  } else if (p.step === 4) {
    if (S.flight > 0) {
      p.launched = true
    } else if (p.launched) {
      p.step++
      return true
    } else if (green) {
      // Only practice fills in two seconds; regular modes remain unchanged.
      S.flyCharge = clamp(S.flyCharge + 100 / 120, 0, 100)
      if (S.flyCharge > 99.999) S.flyCharge = 100
    }
  }
  return false
}
