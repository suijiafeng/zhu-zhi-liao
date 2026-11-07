import { sndChime, sndSuccess } from '../audio/sfx.js'
import { gain } from './state.js'

// 按剩余飞行帧划分两段，按钮、速度弧线和按键共用同一时机。
export const CATCH_TICKS = 48
export const GOLD_TICKS = 18

export function catchStage(S) {
  if (!S.flight || S.broken || (S.mode !== 'classic' && S.mode !== 'endless')) return null
  // 压哨放飞也给原本的分数，来不及飞回时不提示接蝉。
  if (S.mode === 'classic' && S.timeLeft <= S.flight) return null
  if (S.caughtAt) return 'caught'
  if (S.flight <= GOLD_TICKS) return 'gold'
  if (S.flight <= CATCH_TICKS) return 'green'
  return 'waiting'
}

export function catchBonus(S, stage) {
  if (stage === 'gold') return gain(S, 200)
  if (stage === 'green') return gain(S, 100)
  return 0
}

export function tryCatch(S, { addToast }) {
  const stage = catchStage(S)
  const bonus = catchBonus(S, stage)
  if (!bonus) return false

  // 锁住接蝉时的光点，飞行仍按原轨迹结束，不提前唤醒场上事件。
  S.caughtAt = S.flight
  S.score += bonus
  S.stats.catches++
  if (stage === 'gold') {
    S.stats.goldCatches++
    sndChime()
  } else {
    sndSuccess()
  }
  addToast(`${stage === 'gold' ? '妙接' : '接住了'} +${bonus}`, true, 'event')
  return true
}
