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

export function stepGame(S, helpers, timestamp, playing) {
  S.tick++
  let end = { over: false }
  if (playing) {
    consumeSpin(S, timestamp)
    if (S.mode === 'leisure') softenLeisureSpeed(S)
    stepPhysics(S, helpers)
    S.voice?.set(S.broken > 0 || S.flight > 0 ? 0 : Math.min(S.speed * 2, 1), S.pinched, S.angle)
    if (S.mode === 'practice') {
      end.practiceComplete = stepPractice(S, helpers)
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
  S.notes.forEach((n) => {
    n.y += n.vy
    n.life--
  })
  S.notes = S.notes.filter((n) => n.life > 0)
  S.toasts.forEach((t) => {
    t.y -= 0.5
    t.life--
  })
  S.toasts = S.toasts.filter((t) => t.life > 0)
  S.confetti.forEach((c) => {
    c.x += c.vx
    c.y += c.vy
    c.rot += c.vr
    c.life--
  })
  S.confetti = S.confetti.filter((c) => c.life > 0 && c.y < S.layout.h + 20)

  stepScene(S)
  return end
}
