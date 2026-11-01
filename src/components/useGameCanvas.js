import { useEffect, useRef } from 'react'
import { updateLayout } from '../game/state.js'
import { drawFrame } from '../game/draw/scene.js'

export function useGameCanvas(S, changePhase) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const loadedRef = useRef(false)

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

  // The landscape may finish loading while the simulation is stopped.
  const refreshLandscape = () => {
    const ctx = canvasRef.current?.getContext('2d')
    if (ctx) drawFrame(ctx, S, loadedRef.current)
  }

  return { canvasRef, wrapRef, loadedRef, refreshLandscape }
}
