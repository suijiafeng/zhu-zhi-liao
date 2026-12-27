import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { unlockAudio } from '../audio/context.js'
import { createCicadaVoice } from '../audio/cicadaVoice.js'
import { sndFly, stopEffects } from '../audio/sfx.js'
import { createGameState, resetRound, tryFly, updateLayout } from '../game/state.js'
import { createEventHelpers } from '../game/events.js'
import { drawFrame } from '../game/draw/scene.js'
import { isNightScene } from '../game/draw/lighting.js'
import { classicHud } from '../game/modes/classic.js'
import { endlessHud } from '../game/modes/endless.js'
import { practiceHud } from '../game/modes/practice.js'
import { pauseLeisure } from '../game/modes/leisure.js'
import { createClock, discardSkippedSpin, sampleTime, beginSpinPointer, moveSpinPointer, endSpinPointer } from '../game/clock.js'
import { canShakeToFly, motionEnabled, requiresMotionPermission } from '../game/motion.js'
import { stepGame } from '../game/simulation.js'
import Landscape from './Landscape.jsx'
import { Icon } from './Icon.jsx'
import Hud from './Hud.jsx'
import PracticeHud, { PracticeComplete } from './PracticeHud.jsx'
import PinchButton from './PinchButton.jsx'
import FlyButton from './FlyButton.jsx'
import OverlayReady from './OverlayReady.jsx'
import OverlayResult from './OverlayResult.jsx'
import SoundToggle from './SoundToggle.jsx'
import './gamePaper.css'

function readHud(S) {
  if (S.practice) return practiceHud(S)
  if (S.leisure) return { mode: 'leisure' }
  return S.mode === 'classic' ? classicHud(S) : endlessHud(S)
}

function mapPointer({ clientX, clientY }, rect, { w, h, cx, cy }) {
  const dx = (clientX - rect.left) * w / rect.width - cx
  const dy = (clientY - rect.top) * h / rect.height - cy
  return { angle: Math.atan2(dy, dx), distance: Math.hypot(dx, dy) }
}

function stopSound(S) {
  pauseLeisure(S)
  S.voice?.silence()
  stopEffects()
}

function keepDialogFocus(e) {
  if (e.key !== 'Tab') return
  const dialog = e.target.closest?.('[role="dialog"]')
  if (!dialog) return
  const controls = dialog.querySelectorAll('button:enabled, summary')
  const first = controls[0]
  const last = controls[controls.length - 1]
  if (e.target === (e.shiftKey ? first : last)) {
    e.preventDefault()
    const next = e.shiftKey ? last : first
    next.focus()
  }
}

function PauseMenu({ mode, hud, onResume, onRestart, onBack, soundOn, onToggleSound }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title" aria-describedby={mode !== 'leisure' ? 'pause-note' : undefined}>
      <div className="overlay-card pause-card">
        <div className="dialog-heading">
          <h2 id="pause-title">已暂停</h2>
          <SoundToggle on={soundOn} onToggle={onToggleSound} />
        </div>
        {mode === 'classic' || mode === 'endless' ? (
          <p className="pause-status">
            得分 {hud.score} · {mode === 'classic' ? '剩余' : '存活'} {hud.time} 秒
          </p>
        ) : null}
        {mode !== 'leisure' && <p id="pause-note">重开或退出会丢失本局进度</p>}
        <div className="overlay-actions">
          <button type="button" className="btn btn-primary" autoFocus onClick={onResume}>继续游戏</button>
          <button type="button" className="btn btn-ghost" onClick={onRestart}>重新开始</button>
          <button type="button" className="btn btn-ghost" onClick={onBack}>{mode === 'practice' ? '退出练习' : '返回首页'}</button>
        </div>
      </div>
    </div>
  )
}

export default function Game({ mode, best, onGameOver, onBack, soundOn, onToggleSound, onSelectMode, onPracticeComplete, touchDevice, motionPermission, onRequestMotion }) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const loadedRef = useRef(false)
  const pinches = useRef(new Set())
  const stateRef = useRef(null)
  if (!stateRef.current) stateRef.current = createGameState(mode)
  const S = stateRef.current
  const helpers = useMemo(() => createEventHelpers(S), [S])
  const [phase, setPhase] = useState(S.practice || S.leisure ? 'playing' : 'ready')
  const [hud, setHud] = useState(() => readHud(S))
  const [pinched, setPinched] = useState(false)
  const [result, setResult] = useState(null)
  const isNight = isNightScene(S.mod)

  // Stop pending input and animation callbacks immediately, before React commits.
  const currentPhase = useRef(phase)
  const changePhase = (next) => {
    setPinched(false)
    currentPhase.current = next
    setPhase(next)
  }

  const releaseInputs = () => {
    const canvas = canvasRef.current
    const id = S.spinPointerId
    if (id != null) {
      endSpinPointer(S, id)
      if (canvas?.hasPointerCapture?.(id)) canvas.releasePointerCapture(id)
    }
    S.spinQueue = []
    pinches.current.clear()
    S.pinched = false
  }

  const holdPinch = (source) => {
    if (currentPhase.current !== 'playing') return
    pinches.current.add(source)
    S.pinched = true
    setPinched(true)
  }

  const releasePinch = (source) => {
    if (!pinches.current.delete(source)) return
    S.pinched = pinches.current.size > 0
    setPinched(S.pinched)
  }

  const onPtrDown = (e) => {
    if (currentPhase.current !== 'playing' || e.button !== 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    if (!beginSpinPointer(S, e.pointerId, mapPointer(e, rect, S.layout))) return
    e.preventDefault()
    unlockAudio()
    e.currentTarget.focus({ preventScroll: true })
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {
      // Pointer leave/up also releases an uncaptured gesture.
    }
  }

  const onPtrMove = (e) => {
    if (currentPhase.current !== 'playing' || S.spinPointerId !== e.pointerId) return
    e.preventDefault()
    const rect = e.currentTarget.getBoundingClientRect()
    const batch = e.nativeEvent.getCoalescedEvents?.()
    const samples = batch?.length ? batch : [e]
    const now = performance.now()
    const latest = samples[samples.length - 1].timeStamp
    for (const sample of samples) {
      const time = sampleTime(sample.timeStamp, latest, now)
      moveSpinPointer(S, e.pointerId, mapPointer(sample, rect, S.layout), time)
    }
  }

  const onPtrUp = (e) => endSpinPointer(S, e.pointerId)

  const doFly = () => {
    if (!canShakeToFly(S, currentPhase.current, document.hidden)) return
    if (tryFly(S, helpers)) {
      setHud(readHud(S))
      sndFly()
    }
  }

  const pause = () => {
    if (currentPhase.current !== 'playing') return
    changePhase('paused')
    releaseInputs()
    stopSound(S)
    setHud(readHud(S))
  }

  const resume = () => {
    if (currentPhase.current !== 'paused' || document.hidden) return
    unlockAudio()
    changePhase('playing')
  }

  const start = () => {
    if (currentPhase.current === 'playing') return
    releaseInputs()
    stopSound(S)
    unlockAudio()
    // Keep the previewed draw on the first round only.
    const mod = resetRound(S, mode, currentPhase.current === 'ready' ? S.mod : undefined)
    if (S.practice || S.leisure) (S.practice || S.leisure).reducedMotion = S.reducedMotion
    if (!S.practice && !S.leisure && currentPhase.current !== 'ready') helpers.addToast(mod.name)
    setResult(null)
    setHud(readHud(S))
    changePhase('playing')
  }

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotion = () => {
      S.reducedMotion = motion.matches
      if (S.practice || S.leisure) (S.practice || S.leisure).reducedMotion = S.reducedMotion
    }
    syncMotion()
    motion.addEventListener?.('change', syncMotion)
    return () => {
      motion.removeEventListener?.('change', syncMotion)
      releaseInputs()
      stopSound(S)
      S.voice?.stop()
      S.voice = null
    }
  }, [])

  useEffect(() => {
    if (!soundOn) {
      S.echoStop?.()
      S.echoStop = null
      S.voice?.silence()
      stopEffects()
    }
  }, [soundOn])

  useEffect(() => {
    const down = (e) => {
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape' && !e.repeat) {
        if (phase === 'playing') pause()
        else if (phase === 'paused') resume()
        else if (phase === 'ready') onBack()
        return
      }
      if (phase !== 'playing') return
      if (e.code === 'Space') {
        if (e.target.closest?.('button:not(.pinch-btn)')) return
        e.preventDefault()
        if (!e.repeat) holdPinch('Space')
      }
      if (e.code === 'KeyF' && !e.repeat) {
        e.preventDefault()
        doFly()
      }
    }
    const up = (e) => {
      if (e.code === 'Space') releasePinch('Space')
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [phase])

  useEffect(() => {
    if (phase !== 'playing' || S.leisure || !motionEnabled(motionPermission)) return
    let lastShake = 0
    const onMotion = (e) => {
      if (!canShakeToFly(S, currentPhase.current, document.hidden)) return
      const a = e.accelerationIncludingGravity
      if (!a) return
      const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0)
      const now = performance.now()
      if (mag > 28 && now - lastShake > 900) {
        lastShake = now
        doFly()
      }
    }
    window.addEventListener('devicemotion', onMotion)
    return () => window.removeEventListener('devicemotion', onMotion)
  }, [phase, motionPermission])

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      changePhase('unavailable')
      return
    }
    let previousSize
    const syncSize = () => {
      const vw = wrap.clientWidth
      const vh = wrap.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const size = `${vw}x${vh}@${dpr}`
      if (!vw || !vh || size === previousSize) return
      previousSize = size
      const layout = updateLayout(S, vw, vh)
      const scale = Math.min(dpr, 4096 / Math.max(vw, vh), Math.sqrt(8_000_000 / (vw * vh)))
      canvas.width = Math.max(1, Math.floor(vw * scale))
      canvas.height = Math.max(1, Math.floor(vh * scale))
      ctx.setTransform(canvas.width / layout.w, 0, 0, canvas.height / layout.h, 0, 0)
      S.lastPtrAngle = null
      S.spinQueue = []
      drawFrame(ctx, S, loadedRef.current)
    }
    syncSize()
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(syncSize) : null
    ro?.observe(wrap)
    window.addEventListener('resize', syncSize)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', syncSize)
    }
  }, [])

  useEffect(() => {
    if (phase !== 'playing') return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.focus({ preventScroll: true })
    if (!S.voice) {
      try {
        S.voice = createCicadaVoice()
      } catch {
        // Continue silently if the browser cannot create the Web Audio graph.
        S.voice = null
      }
    }

    const clock = createClock(performance.now(), cutoff => discardSkippedSpin(S, cutoff))
    let raf
    const tick = (timestamp) => {
      const previousStep = S.practice?.step
      const score = S.score
      const combo = S.combo
      const charged = S.flyCharge >= 100
      const wasPinching = previousStep === 3 && (S.pinched || S.practice.steady > 0)
      const end = stepGame(S, helpers, timestamp, true)
      if (end.practiceComplete || end.over) {
        releaseInputs()
        stopSound(S)
        if (end.practiceComplete) {
          changePhase('practice-complete')
          onPracticeComplete?.()
        } else {
          changePhase('over')
          const newBest = onGameOver(end.result)
          setResult({ ...end.result, newBest })
        }
        return false
      }
      // Commit discrete rewards before the canvas paints the same beat.
      // Keep charge and timer updates on the ordinary, batched path.
      const changed = score !== S.score || combo !== S.combo || charged !== (S.flyCharge >= 100)
      if (changed || previousStep !== S.practice?.step) {
        flushSync(() => setHud(readHud(S)))
      } else if (!S.leisure && (S.tick % 6 === 0 || wasPinching)) {
        setHud(readHud(S))
      }
      return true
    }

    const loop = (now) => {
      if (currentPhase.current !== 'playing') return
      const lastTick = S.tick
      clock.advance(now, tick)
      if (lastTick !== S.tick) drawFrame(ctx, S, loadedRef.current)
      if (currentPhase.current === 'playing') raf = requestAnimationFrame(loop)
    }

    const onVisibility = () => { if (document.hidden) pause() }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', pause)
    if (document.hidden) pause()
    else raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', pause)
    }
  }, [phase])

  // The landscape may finish loading while the simulation is stopped.
  const refreshLandscape = () => {
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) drawFrame(ctx, S, loadedRef.current)
  }

  return (
    <div className={`game-shell ${isNight ? 'game-shell--night' : ''} game-shell--${mode} ${S.practice ? 'practice-step-' + hud.step : ''}`}
      onLoad={refreshLandscape} onError={refreshLandscape}>
      <Landscape night={isNight} loadedRef={loadedRef} />
      <div className="playfield" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="game-canvas"
          tabIndex={phase === 'playing' ? -1 : undefined}
          aria-hidden={phase !== 'playing'}
          aria-label={touchDevice ? '按住画面，绕竹棒画圈' : S.leisure
            ? '绕竹棒画圈，空格掐线，Esc 暂停' : '绕竹棒画圈，空格掐线，F 放飞，Esc 暂停'}
          onPointerDown={onPtrDown}
          onPointerMove={onPtrMove}
          onPointerUp={onPtrUp}
          onPointerCancel={onPtrUp}
          onLostPointerCapture={onPtrUp}
          onPointerLeave={(e) => { if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) onPtrUp(e) }}
          onContextMenu={(e) => e.preventDefault()}
        />
      </div>
      <div className="ui-chrome" onKeyDown={keepDialogFocus}>
        {phase === 'playing' && (
          <>
            <div className="play-bar">
              {S.practice ? <PracticeHud hud={hud} /> : S.leisure ? (
                <header className="leisure-header">
                  <div className="leisure-heading"><strong>闲甩</strong><span>{S.mod.name}</span></div>
                </header>
              ) : <Hud hud={hud} best={best} />}
              <div className="play-tools">
                <button type="button" className="round-btn" aria-label="暂停" title="暂停（Esc）"
                  aria-keyshortcuts="Escape" onClick={pause}>
                  <Icon name="pause" />
                </button>
              </div>
            </div>
            <PinchButton held={pinched} practice={S.practice && hud.step === 3 ? hud : undefined}
              onDown={holdPinch} onUp={releasePinch} />
            {!S.leisure && (!S.practice || (hud.step === 4 && !hud.launched)) && (
              <FlyButton onFly={doFly} ready={hud.fly} charge={S.practice ? hud.progress * 100 : hud.charge} />
            )}
          </>
        )}
        {phase === 'paused' && (
          <PauseMenu mode={mode} hud={hud} onResume={resume} onRestart={start} onBack={onBack}
            soundOn={soundOn} onToggleSound={onToggleSound} />
        )}
        {phase === 'unavailable' && (
          <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="canvas-error">
            <div className="overlay-card">
              <h2 id="canvas-error">无法打开游戏画布</h2>
              <p>请刷新页面，或换用支持 Canvas 的浏览器。</p>
              <button className="btn btn-primary" type="button" autoFocus onClick={onBack}>返回首页</button>
            </div>
          </div>
        )}
        {phase === 'ready' && (
          <OverlayReady mode={mode} mod={S.mod} onStart={start} onBack={onBack} touchDevice={touchDevice}
            motionPermission={touchDevice && requiresMotionPermission() ? motionPermission : undefined}
            onRequestMotion={onRequestMotion} best={best} />
        )}
        {phase === 'practice-complete' && <PracticeComplete onSelect={onSelectMode} onBack={onBack} />}
        {phase === 'over' && result && (
          <OverlayResult result={result} onRetry={start} onBack={onBack} />
        )}
      </div>
    </div>
  )
}
