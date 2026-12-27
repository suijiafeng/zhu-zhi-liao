import { practiceHud } from '../game/modes/practice.js'
import PracticeHud, { PracticeComplete } from './PracticeHud.jsx'
import { pauseLeisure } from '../game/modes/leisure.js'
import { useEffect, useRef, useState } from 'react'
import { unlockAudio } from '../audio/context.js'
import { createCicadaVoice } from '../audio/cicadaVoice.js'
import { sndFly } from '../audio/sfx.js'
import { createGameState, resetRound, tryFly, updateLayout } from '../game/state.js'
import { createEventHelpers } from '../game/events.js'
import { drawFrame } from '../game/draw/scene.js'
import { classicHud } from '../game/modes/classic.js'
import { endlessHud } from '../game/modes/endless.js'
import { createClock, discardSkippedSpin, sampleTime, beginSpinPointer, moveSpinPointer, endSpinPointer } from '../game/clock.js'
import { ROUND_TIME } from '../game/constants.js'
import { canShakeToFly, motionEnabled, requiresMotionPermission } from '../game/motion.js'
import { stepGame } from '../game/simulation.js'
import Hud from './Hud.jsx'
import PinchButton from './PinchButton.jsx'
import FlyButton from './FlyButton.jsx'
import OverlayReady from './OverlayReady.jsx'
import OverlayResult from './OverlayResult.jsx'
import SoundToggle from './SoundToggle.jsx'
import './gamePaper.css'

export default function Game({ mode, best, onGameOver, onBack, soundOn, onToggleSound, onSelectMode, onPracticeComplete, touchDevice, motionPermission, onRequestMotion }) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const helpersRef = useRef(null)
  const tryFlyRef = useRef(null)
  const [phase, setPhase] = useState('ready')
  const [hud, setHud] = useState({
    score: 0,
    time: mode === 'classic' ? ROUND_TIME : 0,
    combo: 0,
    mode,
    shield: false,
    fever: false,
    fly: false,
  })
  const [result, setResult] = useState(null)
  const stateRef = useRef(null)
  if (!stateRef.current) stateRef.current = createGameState(mode)
  const S = stateRef.current

  const mapPointer = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const { w, h, cx, cy } = S.layout
    const clientX = e.clientX ?? e.touches?.[0]?.clientX
    const clientY = e.clientY ?? e.touches?.[0]?.clientY
    const x = ((clientX - rect.left) / rect.width) * w
    const y = ((clientY - rect.top) / rect.height) * h
    return { x, y, angle: Math.atan2(y - cy, x - cx), distance: Math.hypot(x - cx, y - cy) }
  }

  const onPtrDown = (e) => {
    if (e.target.closest?.('.ui-chrome')) return
    unlockAudio()
    if (phase !== 'playing' || (e.pointerType === 'mouse' && e.button !== 0)) return
    if (!beginSpinPointer(S, e.pointerId, mapPointer(e))) return
    e.preventDefault()
    try {
      canvasRef.current.setPointerCapture?.(e.pointerId)
    } catch {}
  }

  const onPtrMove = (e) => {
    if (phase !== 'playing' || S.spinPointerId !== e.pointerId) return
    e.preventDefault()
    const batch = e.nativeEvent.getCoalescedEvents?.()
    const samples = batch?.length ? batch : [e]
    const now = performance.now()
    const latest = samples[samples.length - 1].timeStamp
    for (const sample of samples) {
      const time = sampleTime(sample.timeStamp, latest, now)
      moveSpinPointer(S, e.pointerId, mapPointer(sample), time)
    }
  }

  const onPtrUp = (e) => {
    if (!endSpinPointer(S, e.pointerId)) return
    try {
      canvasRef.current.releasePointerCapture?.(e.pointerId)
    } catch {}
  }

  const doFly = () => {
    if (phase !== 'playing' || mode === 'leisure' || (mode === 'practice' && S.practice.step !== 4)) return
    const helpers = helpersRef.current || createEventHelpers(S)
    if (tryFly(S, helpers)) sndFly()
  }
  tryFlyRef.current = doFly

  useEffect(() => {
    const down = (e) => {
      if (e.code === 'Space') {
        // Preserve native Space activation of the menu and dialog controls.
        if (phase !== 'playing' || e.target.closest?.('button:not(.pinch-btn)')) return
        e.preventDefault()
        S.pinched = true
      }
      if (e.code === 'KeyF') {
        e.preventDefault()
        tryFlyRef.current?.()
      }
    }
    const up = (e) => {
      if (e.code === 'Space') S.pinched = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'playing' || mode === 'leisure' || !motionEnabled(motionPermission)) return
    let lastShake = 0
    const onMotion = (e) => {
      if (!canShakeToFly(S, phase, document.hidden)) return
      const a = e.accelerationIncludingGravity
      if (!a) return
      const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0)
      const now = performance.now()
      if (mag > 28 && now - lastShake > 900) {
        lastShake = now
        tryFlyRef.current?.()
      }
    }
    window.addEventListener('devicemotion', onMotion)
    return () => window.removeEventListener('devicemotion', onMotion)
  }, [phase, mode, motionPermission])

  const start = () => {
    unlockAudio()
    const mod = resetRound(S, mode)
    if (!S.voice) S.voice = createCicadaVoice()
    const helpers = createEventHelpers(S)
    helpersRef.current = helpers
    S.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (S.practice || S.leisure) (S.practice || S.leisure).reducedMotion = S.reducedMotion
    if (mode === 'practice') {
      setHud(practiceHud(S))
    } else helpers.addToast(`${mod.icon} 今日彩头：${mod.name}`, true)
    setResult(null)
    setPhase('playing')
  }

  useEffect(() => {
    if (mode === 'practice' || mode === 'leisure') start()
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotion = () => {
      S.reducedMotion = motion.matches
      if (S.practice || S.leisure) (S.practice || S.leisure).reducedMotion = S.reducedMotion
    }
    syncMotion()
    motion.addEventListener?.('change', syncMotion)
    return () => motion.removeEventListener?.('change', syncMotion)
  }, [])

  useEffect(() => () => {
    pauseLeisure(S)
    S.voice?.stop()
    S.voice = null
  }, [])

  useEffect(() => {
    if (!soundOn && mode === 'leisure') {
      S.echoStop?.()
      S.echoStop = null
      S.voice?.silence()
    }
  }, [soundOn, mode])

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const syncSize = () => {
      const vw = wrap.clientWidth
      const vh = wrap.clientHeight
      if (!vw || !vh) return
      const layout = updateLayout(S, vw, vh)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const scale = Math.min(dpr, 4096 / Math.max(vw, vh), Math.sqrt(8_000_000 / (vw * vh)))
      canvas.width = Math.max(1, Math.floor(vw * scale))
      canvas.height = Math.max(1, Math.floor(vh * scale))
      canvas.style.width = '100%'
      canvas.style.height = '100%'
      const ctx = canvas.getContext('2d')
      ctx.setTransform(canvas.width / layout.w, 0, 0, canvas.height / layout.h, 0, 0)
      S.lastPtrAngle = null
      S.spinQueue = []
    }

    syncSize()
    const ro = new ResizeObserver(syncSize)
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    let raf
    const helpers = createEventHelpers(S)
    helpersRef.current = helpers

    const clock = createClock(performance.now(), cutoff => discardSkippedSpin(S, cutoff))
    let ended = false
    const tick = (timestamp) => {
      if (ended) return false
      const pinchStep = S.practice?.step === 3
      const hadPinchProgress = pinchStep && S.practice.steady > 0
      const end = stepGame(S, helpers, timestamp, phase === 'playing')
      if (phase === 'playing') {
        if (end.practiceComplete) {
          ended = true
          S.voice?.silence()
          onPracticeComplete?.()
          setPhase('practice-complete')
        }
        if (end.over) {
          ended = true
          S.voice?.set(0, false)
          const newBest = onGameOver(end.result)
          setResult({ ...end.result, newBest })
          setPhase('over')
        }
        if (mode !== 'leisure' && (S.tick % 6 === 0 || end.over || end.practiceComplete ||
          (pinchStep && (S.pinched || hadPinchProgress || S.practice.step !== 3)))) {
          setHud(mode === 'practice' ? practiceHud(S) : mode === 'classic' ? classicHud(S) : endlessHud(S))
        }
      }
      return !ended
    }
    const loop = (now) => {
      if (!document.hidden) {
        clock.advance(now, tick)
        drawFrame(ctx, S)
      }
      raf = requestAnimationFrame(loop)
    }
    const pause = () => {
      clock.reset(performance.now())
      S.spinQueue = []
      S.ptrActive = false
      S.spinPointerId = null
      S.lastPtrAngle = null
      S.pinched = false
      if (document.hidden) {
        if (mode === 'leisure') { pauseLeisure(S); S.voice?.silence() }
        else S.voice?.set(0, false)
      }
    }
    document.addEventListener('visibilitychange', pause)
    window.addEventListener('blur', pause)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', pause)
      window.removeEventListener('blur', pause)
    }
  }, [phase, mode])

  return (
    <div className={`game-shell ${phase === 'playing' && S.mod?.dark ? 'game-shell--night' : ''} ${mode === 'leisure' ? 'game-shell--leisure' : mode === 'practice' ? 'game-shell--practice' : ''} ${mode === 'practice' ? 'practice-step-' + (hud.step ?? 0) : ''}`} ref={wrapRef}>
      <canvas
        ref={canvasRef}
        className="game-canvas"
        aria-label={touchDevice ? "绕竹棒中心画圈，点击掐线或放飞" : "绕竹棒中心画圈，空格掐线，F 放飞"}
        onPointerDown={onPtrDown}
        onPointerMove={onPtrMove}
        onPointerUp={onPtrUp}
        onPointerCancel={onPtrUp}
        onLostPointerCapture={onPtrUp}
      />
      <div className="ui-chrome">
        {phase === 'playing' && (
          <div className={`play-bar ${mode === 'practice' ? 'play-bar--practice' : ''}`}>
            {mode === 'practice' ? <PracticeHud hud={hud} onBack={onBack} /> : (
              <>
                <button type="button" className={`play-back ${mode === 'leisure' ? 'leisure-back' : ''}`}
                  aria-label="返回首页" title="返回首页" onClick={() => {
                    if (mode === 'leisure' || window.confirm('本局尚未结束，确定返回首页？')) onBack()
                  }}>
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m14 6-6 6 6 6M8 12h13" /></svg>
                  <span>返回</span>
                </button>
                {mode === 'leisure' ? (
                  <header className="leisure-header">
                    <div className="leisure-heading"><strong>闲甩</strong><span>{S.mod?.name}</span></div>
                  </header>
                ) : <Hud hud={hud} best={best} />}
              </>
            )}
            <SoundToggle on={soundOn} onToggle={onToggleSound} />
          </div>
        )}
        {phase === 'playing' && (
          <>
            <PinchButton
              practice={mode === 'practice' && hud.step === 3 ? hud : undefined}
              onDown={() => {
                S.pinched = true
              }}
              onUp={() => {
                S.pinched = false
              }}
            />
            {hud.fly && <FlyButton onFly={doFly} />}
          </>
        )}
        {phase === 'ready' && mode !== 'practice' && mode !== 'leisure' && (
          <OverlayReady mode={mode} onStart={start} onBack={onBack} touchDevice={touchDevice}
            motionPermission={touchDevice && requiresMotionPermission() ? motionPermission : undefined}
            onRequestMotion={onRequestMotion} soundOn={soundOn} onToggleSound={onToggleSound} />
        )}
        {phase === 'practice-complete' && <PracticeComplete onSelect={onSelectMode} onBack={onBack} />}
        {phase === 'over' && result && (
          <OverlayResult
            result={result}
            onRetry={start}
            onBack={onBack}
          />
        )}
      </div>
    </div>
  )
}
