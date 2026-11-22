import { stepPractice } from './modes/practice.js'
import { stepLeisure, softenLeisureSpeed } from './modes/leisure.js'
import { sndStreetReply, sndThunder, sndWildWa } from '../audio/sfx.js'
import { STREET_LAST_CALL_SECONDS } from '../audio/street.js'
import { stepPhysics } from './physics.js'
import { stepScoring } from './scoring.js'
import { updateEvent } from './events.js'
import { classicTickEnd } from './modes/classic.js'
import { endlessTickEnd } from './modes/endless.js'
import { stepScene } from './draw/scene.js'
import { consumeSpin } from './clock.js'
import { stepReactions } from './environment/interactions.js'
import { isSevereWeather, thunderPhase } from './environment/weather.js'

function leisureReply(S) {
  S.echoStop?.()
  const L = S.leisure
  const severe = isSevereWeather(S.environment.weather)
  // 散场只演一次。静音、暂停、重新起甩打断时，下次仍从这一段开始。
  if (!severe && L.street < 2) {
    const second = L.street === 1
    S.echoStop = sndStreetReply(second, () => {
      L.street++
      S.echoStop = null
    })
    if (S.echoStop) {
      if (second) L.lastCallAt = S.tick + Math.round(STREET_LAST_CALL_SECONDS * 60)
      return
    }
  }
  S.echoStop = severe ? sndWildWa(.045) : sndWildWa()
}

export function stepGame(S, helpers, timestamp, playing) {
  S.tick++
  let end = { over: false }
  if (playing) {
    consumeSpin(S, timestamp)
    if (S.mode === 'leisure') softenLeisureSpeed(S)
    stepPhysics(S, helpers)
    if (S.mode === 'practice') {
      end.practiceComplete = stepPractice(S)
    } else if (S.mode === 'leisure') {
      stepLeisure(S, () => leisureReply(S))
      if (S.echoStop && S.tick === S.leisure.lastCallAt) S.leisure.echo = 60
    } else {
      stepScoring(S, helpers)
      updateEvent(S, helpers)
    }
    if (stepReactions(S)) sndWildWa(.035)
    // 雷声比云间闪电晚约三分之二秒，菜单、暂停时不积压延时回调。
    if (S.environment.thunderstorm && !S.fever && thunderPhase(S.tick) === 40) sndThunder()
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
