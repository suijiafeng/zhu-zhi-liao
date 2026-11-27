import { visualRand } from './utils.js'
import { swingAxes } from './swing.js'
import { newPractice } from './modes/practice.js'
import { newLeisure } from './modes/leisure.js'
import { DESIGN_W, DESIGN_H, FLIGHT_TICKS, ROUND_TIME } from './constants.js'
import { pickMod, rollZone, MODS } from './scenarios.js'
import { roundEnvironment } from './environment.js'
import { newReactions } from './environment/interactions.js'

export function createCrowdFaces() {
  return Array.from({ length: 9 }, () => ({
    jump: 0,
    wa: 0,
  }))
}

function makeLayout(w, h) {
  const portrait = w < h
  const orbitX = Math.min(w * (portrait ? .312 : .266), h * .49)
  const cy = Math.min(Math.round(h * (portrait ? .41 : .37)), h - 398)
  const toyWidth = Math.min(w * (portrait ? .277 : .174), h * .28, orbitX * .9)
  // 给自然悬垂的竹蝉留出一个身位，最低点不碰扇形仪表。
  const hangLength = Math.min(orbitX * 1.08, (h - 228 - cy - toyWidth * .36) / .95)
  return {
    w, h, cx: w / 2, cy, hangLength, toyWidth,
    gaugeWidth: Math.min(w * .45, 232),
    gaugeBottom: Math.max(64, h * .0725),
    radius: Math.min(DESIGN_W, w, h) * .3,
    orbitX, orbitY: Math.min(h * .135, orbitX * .76),
  }
}

function baseRoundFields(mode, mod, layout, previousScene) {
  const angle = Math.PI * .38
  const cicX = Math.cos(angle) * layout.hangLength * .9
  const cicY = Math.sin(angle) * layout.hangLength * .9
  const m = mod || (mode === 'practice' ? MODS[0] : pickMod())
  return {
    mode,
    leisure: mode === 'leisure' ? newLeisure() : null,
    practice: mode === 'practice' ? newPractice() : null,
    mod: m,
    environment: roundEnvironment(m, previousScene),
    reactions: newReactions(),
    angle,
    direction: 1,
    guideAngle: -Math.PI / 2,
    lastPtrDirection: 0,
    speed: 0,
    hand: null,
    pinched: false,
    tension: 0,
    broken: 0,
    brokenN: 0,
    breakReason: null,
    crowd: m.startCrowd || 0,
    cheerFrames: 0,
    score: 0,
    combo: 0,
    comboT: 0,
    maxCombo: 0,
    zone: mode === 'practice' ? { lo: .16, hi: .28 } : rollZone(m),
    zoneTimer: 0,
    inZoneFrames: 0,
    fever: 0,
    event: null,
    catStrike: null,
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
      catches: 0,
      goldCatches: 0,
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
    caughtAt: 0,
    rope: null,
    swing: null,
    cicX,
    cicY,
    cicVX: 0,
    cicVY: 0,
  }
}

export function createGameState(mode = 'classic', previousScene) {
  const layout = makeLayout(DESIGN_W, DESIGN_H)
  return {
    layout,
    ...baseRoundFields(mode, null, layout, previousScene),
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
  }
}

export function resetRound(S, mode, mod) {
  Object.assign(S, baseRoundFields(mode, mod, S.layout, S.environment))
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
  const old = S.layout
  if (old.w === w && old.h === h) return old
  const layout = makeLayout(w, h)
  const before = swingAxes(S, old)
  const after = swingAxes(S, layout)
  for (const key of ['cicX', 'cicVX']) S[key] *= after.rx / before.rx
  for (const key of ['cicY', 'cicVY']) S[key] *= after.ry / before.ry
  // A rotation also changes the world coordinates of airborne effects and visitors.
  for (const particle of [...S.trail, ...S.scenery, ...S.confetti]) {
    particle.x *= w / old.w
    particle.y *= h / old.h
  }
  const ev = S.event
  if (ev?.type === 'nap') ev.x += w - old.w
  if (ev?.type === 'cat') ev.px *= w / old.w
  if (ev?.type === 'rosin') {
    ev.x += layout.cx - old.cx
    ev.y += layout.cy - old.cy
  }
  S.rope = null
  S.layout = layout
  return S.layout
}

export function gain(S, n) {
  return Math.round(n * (S.mod?.mult || 1))
}

export function tryFly(S, { addToast, burstConfetti }) {
  if (S.flight > 0 || S.flyCharge < 100 || S.broken > 0) return false
  const bonus = gain(S, 500)
  S.flight = FLIGHT_TICKS
  S.inZoneFrames = 0
  S.flyCharge = 0
  S.speed = 0
  S.trail = []
  if (S.mode !== 'practice') S.score += bonus
  S.crowd = Math.min(100, S.crowd + 30)
  S.stats.flights++
  S.shake = 8
  S.crowdFaces.forEach((f) => {
    f.jump = visualRand(S, 12, 22)
    f.wa = 36
  })
  if (S.mode !== 'practice') addToast(`放飞 +${bonus}`, true)
  burstConfetti(30)
  return true
}
