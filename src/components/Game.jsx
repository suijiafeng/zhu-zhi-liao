import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { unlockAudio } from '../audio/context.js'
import { createCicadaVoice } from '../audio/cicadaVoice.js'
import { sndFly, stopEffects } from '../audio/sfx.js'
import { createGameState, resetRound, tryFly } from '../game/state.js'
import { catchStage, tryCatch } from '../game/flight.js'
import { createEventHelpers } from '../game/events.js'
import { drawFrame } from '../game/draw/scene.js'
import { describeEnvironment } from '../game/environment.js'
import { classicHud } from '../game/modes/classic.js'
import { endlessHud } from '../game/modes/endless.js'
import { practiceHud } from '../game/modes/practice.js'
import { pauseLeisure } from '../game/modes/leisure.js'
import { createClock, discardSkippedSpin } from '../game/clock.js'
import { canShakeToFly, requiresMotionPermission } from '../game/motion.js'
import { stepGame } from '../game/simulation.js'
import Landscape from './Landscape.jsx'
import Hud from './Hud.jsx'
import PracticeHud, { PracticeComplete } from './PracticeHud.jsx'
import PinchButton from './PinchButton.jsx'
import FlyButton from './FlyButton.jsx'
import OverlayReady from './OverlayReady.jsx'
import OverlayResult from './OverlayResult.jsx'
import PauseMenu from './PauseMenu.jsx'
import RoundMenu from './RoundMenu.jsx'
import { MenuButton } from './TagMenu.jsx'
import { Button, Panel } from './Silk.jsx'
import { useGameCanvas } from './useGameCanvas.js'
import { useGameInput } from './useGameInput.js'
import './gamePaper.css'
import './roundPanels.css'

function readHud(S) {
  if (S.practice) return practiceHud(S)
  if (S.leisure) return { mode: 'leisure', scene: describeEnvironment(S.environment), night: !!S.environment.night }
  return S.mode === 'classic' ? classicHud(S) : endlessHud(S)
}

function stopSound(S, { keepProgress = false } = {}) {
  if (keepProgress) {
    S.echoStop?.()
    S.echoStop = null
  } else {
    pauseLeisure(S)
  }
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

export default function Game({ mode, best, lastSceneRef, onGameOver, onBack, soundOn, onToggleSound, onSelectMode, onPracticeComplete, touchDevice, motionPermission, onRequestMotion, inheritance }) {
  const gameRef = useRef(null)
  const stateRef = useRef(null)
  if (!stateRef.current) {
    stateRef.current = createGameState(mode, lastSceneRef.current)
    stateRef.current.inheritance = inheritance
  }
  const S = stateRef.current
  const helpers = useMemo(() => createEventHelpers(S), [S])
  const [phase, setPhase] = useState(S.practice || S.leisure ? 'playing' : 'ready')
  const [hud, setHud] = useState(() => readHud(S))
  const [result, setResult] = useState(null)
  const showField = phase === 'playing' || phase === 'menu'

  // Stop pending input and animation callbacks immediately, before React commits.
  const currentPhase = useRef(phase)
  const changePhase = (next) => {
    currentPhase.current = next
    setPhase(next)
  }

  const doFly = () => {
    if (S.flight) {
      if (currentPhase.current === 'playing' && !document.hidden && tryCatch(S, helpers)) setHud(readHud(S))
      return
    }
    if (!canShakeToFly(S, currentPhase.current, document.hidden)) return
    if (tryFly(S, helpers)) {
      setHud(readHud(S))
      sndFly()
    }
  }

  const { canvasRef, wrapRef, chromeRef, landscapeReady } = useGameCanvas(S, changePhase)
  const { pinched, holdPinch, releasePinch, releaseInputs, canvasEvents } = useGameInput({
    S, canvasRef, phase, currentPhase, motionPermission, onFly: doFly, onEscape,
  })

  function onEscape() {
    if (phase === 'playing') pause()
    else if (phase === 'paused' || phase === 'exiting') resume()
    else if (phase === 'ready') onBack()
  }

  function suspend(nextPhase) {
    if (currentPhase.current !== 'playing' && currentPhase.current !== 'menu') return
    changePhase(nextPhase)
    releaseInputs()
    stopSound(S, { keepProgress: nextPhase === 'menu' })
    setHud(readHud(S))
  }

  function pause() {
    suspend('paused')
  }

  function requestExit() {
    if (S.leisure) onBack()
    else suspend('exiting')
  }

  function resume() {
    const current = currentPhase.current
    if ((current !== 'menu' && current !== 'paused' && current !== 'exiting') || document.hidden) return
    unlockAudio()
    changePhase('playing')
  }

  const start = () => {
    if (currentPhase.current === 'playing') return
    releaseInputs()
    stopSound(S)
    unlockAudio()
    // 开演沿用预览里的彩头和景色，只有再来一局才重抽。
    if (currentPhase.current !== 'ready') {
      const mod = resetRound(S, mode)
      if (S.practice || S.leisure) (S.practice || S.leisure).reducedMotion = S.reducedMotion
      else helpers.addToast(mod.name)
    }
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
    if (!soundOn) stopSound(S, { keepProgress: true })
  }, [soundOn])

  useEffect(() => {
    if (phase !== 'playing') return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    lastSceneRef.current = S.environment
    if (S.leisure) setHud(readHud(S))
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
      const previousCatch = catchStage(S)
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
      if (changed || previousStep !== S.practice?.step || previousCatch !== catchStage(S)) {
        flushSync(() => setHud(readHud(S)))
      } else if (S.leisure && S.tick % 15 === 0) {
        const next = readHud(S)
        setHud(prev => (prev.scene === next.scene && prev.night === next.night ? prev : next))
      } else if (!S.leisure && (S.tick % 6 === 0 || wasPinching)) {
        setHud(readHud(S))
      }
      return true
    }

    const loop = (now) => {
      if (currentPhase.current !== 'playing') return
      const lastTick = S.tick
      clock.advance(now, tick)
      if (lastTick !== S.tick) drawFrame(ctx, S, landscapeReady.current)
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

  return (
    <div ref={gameRef} className={`game-shell ${(S.leisure ? hud.night : S.environment.night) ? 'game-shell--night' : ''} game-shell--${mode} ${S.practice ? 'practice-step-' + hud.step : ''}`}>
      <Landscape readyRef={landscapeReady} fieldRef={wrapRef} game={S}
        quiet={showField && !S.leisure} active={phase === 'playing' || phase === 'ready'} />
      <div className="playfield" ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="game-canvas"
          tabIndex={phase === 'playing' ? -1 : undefined}
          aria-hidden={phase !== 'playing'}
          aria-label={touchDevice ? '按住画面，绕竹棒画圈' : S.leisure
            ? '绕竹棒画圈，空格掐线，Esc 暂停' : `绕竹棒画圈，空格掐线，F 放飞${S.practice ? '' : '或接蝉'}，Esc 暂停`}
          {...canvasEvents}
        />
      </div>
      <div className="ui-chrome" ref={chromeRef} onKeyDown={keepDialogFocus}>
        {showField && (
          <>
            <div className="play-bar">
              {S.practice ? <PracticeHud hud={hud} /> : S.leisure ? (
                <header className="leisure-header">
                  <div className="leisure-heading"><strong>闲甩</strong><span>{hud.scene}</span></div>
                </header>
              ) : <Hud hud={hud} />}
            </div>
            <MenuButton open={phase === 'menu'} onClick={() => suspend('menu')}/>
            <PinchButton held={pinched} practice={S.practice && hud.step === 3 ? hud : undefined}
              onDown={holdPinch} onUp={releasePinch} />
            {!S.leisure && (!S.practice || (hud.step === 4 && !hud.launched)) && (
              <FlyButton onFly={doFly} ready={hud.fly} charge={S.practice ? hud.progress * 100 : hud.charge}
                catchStage={hud.catchStage} catchBonus={hud.catchBonus} />
            )}
          </>
        )}
        {phase === 'exiting' && (
          <Panel kind="confirm" title={S.practice ? '退出练习？' : '退出本局？'}
            cover={S.practice ? 'target' : 'spool'} describedBy="exit-note">
            <p id="exit-note">{S.practice ? '下次练习将从第一步开始。' : '本局分数不会计入纪录。'}</p>
            <div className="buttons">
              <Button onClick={onBack}>确认退出</Button>
              <Button main autoFocus onClick={resume}>{S.practice ? '继续练习' : '继续游戏'}</Button>
            </div>
          </Panel>
        )}
        {phase === 'paused' && (
          <PauseMenu mode={mode} hud={hud} onResume={resume} onRestart={start} onBack={onBack}
            scene={describeEnvironment(S.environment)} modName={S.mod.name}
            soundOn={soundOn} onToggleSound={onToggleSound} />
        )}
        {phase === 'unavailable' && (
          <Panel kind="confirm problem" title="无法打开游戏画布" cover="house" describedBy="canvas-note">
            <p id="canvas-note">请刷新页面，或换用<br />支持 Canvas 的浏览器。</p>
            <Button main autoFocus onClick={onBack}>返回首页</Button>
          </Panel>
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
      {phase === 'menu' && (
        <RoundMenu gameRef={gameRef} close={resume} pause={pause} exit={requestExit} confirmExit={!S.leisure}/>
      )}
    </div>
  )
}
