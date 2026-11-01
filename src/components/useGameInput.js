import { useEffect, useRef, useState } from 'react'
import { unlockAudio } from '../audio/context.js'
import { sampleTime, beginSpinPointer, moveSpinPointer, endSpinPointer } from '../game/clock.js'
import { canShakeToFly, motionEnabled } from '../game/motion.js'

function mapPointer({ clientX, clientY }, rect, { w, h, cx, cy }) {
  const dx = (clientX - rect.left) * w / rect.width - cx
  const dy = (clientY - rect.top) * h / rect.height - cy
  return { angle: Math.atan2(dy, dx), distance: Math.hypot(dx, dy) }
}

export function useGameInput({ S, canvasRef, phase, currentPhase, motionPermission, onEscape, onFly }) {
  const pinches = useRef(new Set())
  const [pinched, setPinched] = useState(false)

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
    setPinched(false)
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

  useEffect(() => {
    const down = (e) => {
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape' && !e.repeat) {
        onEscape()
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
        onFly()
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
        onFly()
      }
    }
    window.addEventListener('devicemotion', onMotion)
    return () => window.removeEventListener('devicemotion', onMotion)
  }, [phase, motionPermission])

  const canvasEvents = {
    onPointerDown: onPtrDown,
    onPointerMove: onPtrMove,
    onPointerUp: onPtrUp,
    onPointerCancel: onPtrUp,
    onLostPointerCapture: onPtrUp,
    onPointerLeave(e) {
      if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) onPtrUp(e)
    },
    onContextMenu: e => e.preventDefault(),
  }

  return { pinched, holdPinch, releasePinch, releaseInputs, canvasEvents }
}
