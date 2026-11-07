import { clamp, visualRand } from './utils.js'
import { BEAT_TICKS, COMBO_SHIELD_AT, FEVER_TICKS } from './constants.js'
import {
  beep,
  sndCombo,
  sndCrowdWa,
  sndFanfare,
  sndLightning,
  sndThunder,
} from '../audio/sfx.js'
import { breakThreshold, inZone, isQuietForNap, isScaringCat } from './physics.js'
import { rollZone } from './scenarios.js'
import { gain } from './state.js'

export function stepScoring(S, { addToast, burstConfetti }) {
  if (S.flight > 0) return

  const ev = S.event
  const resting = ev?.type === 'nap' && isQuietForNap(S)
  const tooFast = S.speed > breakThreshold(S)
  const scoring = !resting && !tooFast && inZone(S) && S.broken === 0 && !S.pinched

  if (scoring) {
    // Reuse the usual grace for the first beat; tiny green touches do not
    // refill it. An earned beat is still the only way to renew a streak.
    if (S.combo === 0 && S.inZoneFrames === 0 && S.comboT === 0) S.comboT = 90
    S.inZoneFrames++
    S.crowd = clamp(S.crowd + (S.fever > 0 ? 0.1 : 0.22), 0, 100)
    const before = S.flyCharge
    S.flyCharge = clamp(S.flyCharge + (S.fever > 0 ? 0.4 : 0.22), 0, 100)
    if (before < 100 && S.flyCharge >= 100) {
      sndCombo(10)
    }
    if (S.inZoneFrames === BEAT_TICKS) {
      S.inZoneFrames = 0
      S.combo++
      S.comboT = 90
      // 借风跟正常落拍共用判定，短暂擦过绿区不算一拍。
      if (ev?.type === 'gust' && ev.braced) ev.recovered = true
      // 护盾只随新的一拍发放，抵消断线后剩下的连拍不能直接补盾。
      const shieldEarned = !S.shield && S.combo >= COMBO_SHIELD_AT
      if (shieldEarned) S.shield = true
      if (S.combo > S.maxCombo) S.maxCombo = S.combo
      const mult = S.fever > 0 ? 2 : 1
      const pts = gain(S, 5 * Math.min(S.combo, 15) * mult)
      S.score += pts
      sndCombo(S.combo, shieldEarned)
      S.notes.push({ life: 50, s: pts, shieldEarned })
      if (S.combo % 6 === 0) addToast(`${S.combo} 连击`, false, 'celebration')
    }
  } else {
    if (resting || S.broken || S.pinched || tooFast || S.comboT === 0) S.inZoneFrames = 0
    if (S.flyCharge < 100) S.flyCharge = clamp(S.flyCharge - 0.05, 0, 100)
    // 按事件要求暂时离开绿区，保留已有的连击余量，不额外续时。
    const protectedBeat = resting ||
      (ev?.type === 'cat' && ev.stage === 'stalk' && isScaringCat(S)) ||
      (ev?.type === 'gust' && ev.active && S.pinched)
    if (!protectedBeat) {
      if (!S.pinched) S.crowd = clamp(S.crowd - 0.12, 0, 100)
      if (S.comboT > 0) S.comboT--
      else S.combo = 0
    }
  }

  if (S.fever <= 0) {
    S.zoneTimer++
    const modDrift = S.mod?.driftFrames || 300
    const driftEvery =
      S.mode === 'endless' ? Math.max(180, modDrift - S.survived / 8) : modDrift
    if (S.zoneTimer > driftEvery) {
      S.zoneTimer = 0
      S.zone = rollZone(S.mod)
      if (S.mode === 'endless') {
        const narrow = Math.min(S.survived / 60 / 200, 0.04)
        if (S.zone.hi - S.zone.lo - narrow >= 0.08) S.zone.hi -= narrow
        else S.zone.hi = S.zone.lo + 0.08
      }
      addToast('绿区换位置了')
    }
  } else {
    S.fever--
    if (S.fever === 0) addToast('狂欢结束')
  }

  const feverAt = S.mod?.feverThreshold ?? 100
  // An overdue event gets the next quiet moment before another celebration.
  const eventDue = !S.event && S.eventCooldown <= 0
  if (S.crowd >= feverAt && S.fever <= 0 && !eventDue) {
    S.crowd = 30
    S.cheerFrames = 0
    S.fever = FEVER_TICKS
    S.stats.feverN++
    S.score += gain(S, 100)
    sndCrowdWa()
    sndFanfare()
    S.shake = 10
    burstConfetti(50)
    addToast('满场喝彩', true)
    S.crowdFaces.forEach((f) => {
      f.jump = visualRand(S, 14, 24)
      f.wa = 40
    })
  }

  if (S.crowd > 40) S.crowdFailArmed = true

  S.cheerFrames = S.crowd > 25 ? S.cheerFrames + 1 : 0
  if (S.cheerFrames >= Math.max(20, 90 - S.crowd)) {
    S.cheerFrames = 0
    const f = S.crowdFaces[Math.floor(visualRand(S, 0, S.crowdFaces.length))]
    f.wa = 26
    f.jump = visualRand(S, 6, 12)
    if (visualRand(S, 0, 1) < 0.4) beep(visualRand(S, 300, 380), 0.3, 'sine', 0.04, -80)
  }

  // 雷电彩头的第一阵雨只有几秒，放晴时暂停声光倒计时。
  if (S.environment.rain < .5 || S.fever > 0) return
  if (S.mod?.thunder) {
    S.thunderTimer = (S.thunderTimer ?? visualRand(S, 90, 180)) - 1
    if (S.thunderTimer <= 0) {
      S.thunderTimer = visualRand(S, 220, 360)
      S.shake = 4
      sndThunder()
    }
  }
  if (S.mod?.lightning) {
    S.lightningTimer = (S.lightningTimer ?? visualRand(S, 80, 160)) - 1
    if (S.lightningTimer <= 0) {
      S.lightningTimer = visualRand(S, 200, 340)
      S.flash = 1
      sndLightning()
    }
  }
}
