import { newPractice } from './modes/practice.js'
import { newLeisure } from './modes/leisure.js'
import { DESIGN_W, DESIGN_H, ROUND_TIME } from './constants.js'
import { pickMod, rollZone, MODS } from './scenarios.js'

export function createCrowdFaces() {
  return Array.from({ length: 9 }, (_, i) => ({
    x: 34 + i * 51,
    jump: 0,
    wa: 0,
  }))
}

function baseRoundFields(mode = 'classic', mod = null) {
  const m = mod || (mode === 'practice' ? MODS[0] : pickMod())
  return {
    mode,
    leisure: mode === 'leisure' ? newLeisure() : null,
    practice: mode === 'practice' ? newPractice() : null,
    mod: m,
    angle: 0,
    speed: 0,
    pinched: false,
    tension: 0,
    broken: 0,
    brokenN: 0,
    crowd: m.startCrowd || 0,
    score: 0,
    combo: 0,
    comboT: 0,
    maxCombo: 0,
    zone: mode === 'practice' ? { lo: .16, hi: .28 } : rollZone(m),
    zoneTimer: 0,
    inZoneFrames: 0,
    fever: 0,
    event: null,
    eventCooldown: m.eventCooldownStart ?? (mode === 'endless' ? 360 : 420),
    stats: {
      naps: 0,
      duets: 0,
      feverN: 0,
      gusts: 0,
      rosins: 0,
      shields: 0,
      cats: 0,
      golden: 0,
      flights: 0,
    },
    shake: 0,
    tick: 0,
    timeLeft: ROUND_TIME * 60,
    survived: 0,
    shield: false,
    rosinBoost: 0,
    crowdFailArmed: false,
    flash: 0,
    thunderTimer: null,
    lightningTimer: null,
    flyCharge: 0,
    flight: 0,
    rope: null,
    cicX: 120,
    cicY: 26,
    cicVX: 0,
    cicVY: 0,
    cicPrevX: 120,
    cicPrevY: 26,
  }
}

export function createGameState(mode = 'classic') {
  return {
    ...baseRoundFields(mode),
    lastPtrAngle: null,
    lastPtrDistance: 0,
    ptrActive: false,
    spinPointerId: null,
    spinQueue: [],
    reducedMotion: false,
    visualSeed: 0x726564,
    waves: [],
    notes: [],
    confetti: [],
    scenery: [],
    trail: [],
    crowdFaces: createCrowdFaces(),
    toasts: [],
    voice: null,
    layout: {
      w: DESIGN_W,
      h: DESIGN_H,
      cx: DESIGN_W / 2,
      cy: 280,
      radius: 120,
    },
  }
}

export function resetRound(S, mode) {
  Object.assign(S, baseRoundFields(mode))
  S.lastPtrAngle = null
  S.ptrActive = false
  S.spinPointerId = null
  S.spinQueue = []
  S.visualSeed = 0x726564
  S.shakeX = 0
  S.shakeY = 0
  S.waves = []
  S.notes = []
  S.toasts = []
  S.confetti = []
  S.scenery = []
  S.trail = []
  const R = S.layout?.radius || 120
  S.cicX = R
  S.cicY = 26
  S.cicVX = 0
  S.cicVY = 0
  S.cicPrevX = S.cicX
  S.cicPrevY = S.cicY
  S.crowdFaces.forEach((f) => {
    f.jump = 0
    f.wa = 0
  })
  return S.mod
}

export function updateLayout(S, viewW, viewH) {
  if (viewW <= 0 || viewH <= 0) return S.layout
  const h = Math.max(DESIGN_H, DESIGN_W * viewH / viewW)
  const w = h * viewW / viewH
  const cx = w / 2
  const cy = Math.round(h * 0.42)
  const radius = Math.min(DESIGN_W, w, h) * 0.3
  const ratio = radius / S.layout.radius
  for (const key of ['cicX', 'cicY', 'cicPrevX', 'cicPrevY', 'cicVX', 'cicVY']) S[key] *= ratio
  if (ratio !== 1) S.rope = null
  S.layout = { w, h, cx, cy, radius }
  return S.layout
}

export function gain(S, n) {
  return Math.round(n * (S.mod?.mult || 1))
}

export function tryFly(S, { addToast, burstConfetti }) {
  if (S.flight > 0 || S.flyCharge < 100 || S.broken > 0) return false
  const bonus = gain(S, 500)
  S.flight = 170
  S.inZoneFrames = 0
  S.flyCharge = 0
  S.speed = 0
  S.trail = []
  if (S.mode !== 'practice') S.score += bonus
  S.crowd = Math.min(100, S.crowd + 30)
  S.stats.flights++
  S.shake = 8
  S.crowdFaces.forEach((f) => {
    f.jump = 12 + Math.random() * 10
    f.wa = 36
  })
  addToast(S.mode === 'practice' ? '飞上天啦！' : `飞上天啦！+${bonus}`, true)
  burstConfetti(30)
  return true
}
