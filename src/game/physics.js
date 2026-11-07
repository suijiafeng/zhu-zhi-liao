import { BREAK_SPEED, CAT_SCARE_LO, SPIN_GAIN } from './constants.js'
import { clamp } from './utils.js'
import { sndSnap, sndShield } from '../audio/sfx.js'

function spinRetention(S) {
  const baseDecay = S.pinched ? .968 : .975
  return 1 - (1 - baseDecay) * (S.mod?.decayMult ?? 1)
}

// Solve v = (v + turn * gain) * retention for the hand's angle per tick.
export function guideTurn(S) {
  const { lo, hi } = zoneBounds(S)
  const aimOrange = S.practice?.step === 2 && !S.practice.faster
  const target = S.leisure ? .18 : aimOrange ? (hi + breakThreshold(S)) / 2 : (lo + hi) / 2
  return target * (1 / spinRetention(S) - 1) / SPIN_GAIN
}

export function stepPhysics(S, { addToast }) {
  if (S.shake > 0) {
    S.shake *= 0.85
    if (S.shake < 0.5) S.shake = 0
  }

  if (S.flash > 0) S.flash *= 0.82
  if (S.flash < 0.05) S.flash = 0

  const gustBoost = S.event?.type === 'gust' && S.event.active ? S.event.force : 0
  if (gustBoost > 0 && !S.pinched && !S.flight) {
    S.speed = Math.max(S.speed, gustBoost)
  }

  S.speed *= spinRetention(S)
  // 慢画时的单步增量可能小于正常的停转阈值。
  if (S.speed < (S.ptrActive ? .0001 : .002)) S.speed = 0
  S.angle += S.speed * S.direction

  if (S.rosinBoost > 0) S.rosinBoost--

  const breakAt = breakThreshold(S)
  if (S.speed > breakAt) {
    S.tension += 0.02 * (S.mod?.snapMult ?? 1)
    if (S.tension >= 1 && S.broken === 0) {
      S.inZoneFrames = 0
      if (S.shield) {
        S.shield = false
        S.tension = 0
        S.speed *= 0.55
        S.combo = Math.floor(S.combo / 2)
        S.stats.shields++
        sndShield()
        S.shake = 8
        addToast('护盾保住了线', true, 'danger')
      } else {
        S.broken = 70
        S.breakReason = '甩得太快，线断了'
        S.speed = 0
        S.tension = 0
        S.combo = 0
        S.brokenN++
        S.crowd = clamp(S.crowd - 30, 0, 100)
        if (S.mode !== 'leisure') sndSnap()
        S.shake = 14
        addToast(S.breakReason, true, 'danger')
      }
    }
  } else {
    S.tension = clamp(S.tension - 0.015 - (S.rosinBoost > 0 ? 0.02 : 0), 0, 1)
  }

  if (S.broken > 0) {
    S.lastPtrAngle = null
    S.broken--
    if (S.broken === 0 && (S.mode === 'leisure' || S.mode === 'practice')) addToast('线系好了', false, 'danger')
  }

  if (S.flight > 0) {
    S.lastPtrAngle = null
    S.flight--
    if (S.flight === 0) {
      if (!S.practice && !S.caughtAt) addToast('竹蝉回来了')
      S.caughtAt = 0
    }
  }
}

export function isQuietForNap(S) {
  return S.pinched || S.speed <= 0.1
}

export function zoneBounds(S) {
  const widen = (S.fever > 0 ? 0.05 : 0) + (S.rosinBoost > 0 ? 0.04 : 0)
  return {
    lo: Math.max(0, S.zone.lo - widen),
    hi: Math.min(S.zone.hi + widen, breakThreshold(S)),
  }
}

export function inZone(S) {
  const { lo, hi } = zoneBounds(S)
  return S.speed >= lo && S.speed <= hi
}

export function breakThreshold(S) {
  return BREAK_SPEED - (S.mode === 'endless' ? Math.min(S.survived / 60 / 180, 0.06) : 0)
}

// A loud, controlled call scares the cat; pinching the string silences the toy.
// This is independent of the device's sound setting so muted play stays fair.
export function isScaringCat(S) {
  return !S.pinched && !S.broken && !S.flight &&
    S.speed >= CAT_SCARE_LO && S.speed <= breakThreshold(S)
}
