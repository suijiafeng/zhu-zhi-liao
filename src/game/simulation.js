import { stepPractice } from './modes/practice.js'
import { stepLeisure, softenLeisureSpeed } from './modes/leisure.js'
import { sndWildWa } from '../audio/sfx.js'
import { stepPhysics } from './physics.js'
import { stepScoring } from './scoring.js'
import { updateEvent } from './events.js'
import { classicTickEnd } from './modes/classic.js'
import { endlessTickEnd } from './modes/endless.js'
import { stepScene } from './draw/scene.js'
import { consumeSpin } from './clock.js'
import { environmentAt } from './environment.js'

export function stepGame(S, helpers, timestamp, playing) {
  S.tick++
  let end = { over: false }
  if (playing) {
    if (!S.reducedMotion) S.environment = environmentAt(S.tick / 60, S.mode, S.mod)
    consumeSpin(S, timestamp)
    if (S.mode === 'leisure') softenLeisureSpeed(S)
    stepPhysics(S, helpers)
    if (S.mode === 'practice') {
      end.practiceComplete = stepPractice(S)
    } else if (S.mode === 'leisure') {
      stepLeisure(S, () => {
        S.echoStop?.()
        S.echoStop = sndWildWa()
      })
    } else {
      stepScoring(S, helpers)
      updateEvent(S, helpers)
    }
    if (S.speed > 0.12 && !S.pinched && S.flight === 0 && S.tick % 12 === 0) {
      S.waves.push({ r: 30, life: 40 })
    }
    if (S.mode !== 'leisure' && S.mode !== 'practice') end = S.mode === 'classic' ? classicTickEnd(S) : endlessTickEnd(S)
  }

  S.waves.forEach((w) => {
    w.r += 2.5
    w.life--
  })
  S.waves = S.waves.filter((w) => w.life > 0)
  S.notes = S.notes.filter(n => --n.life > 0)
  S.toasts = S.toasts.filter(t => --t.life > 0)
  S.confetti.forEach((c) => {
    c.x += c.vx
    c.y += c.vy
    c.rot += c.vr
    c.life--
  })
  S.confetti = S.confetti.filter((c) => c.life > 0 && c.y < S.layout.h + 20)

  stepScene(S)
  if (playing) S.voice?.set(S)
  return end
}
