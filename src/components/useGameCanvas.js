import { useEffect, useRef } from 'react'
import { updateLayout } from '../game/state.js'
import { drawFrame } from '../game/draw/scene.js'

export function useGameCanvas(S, changePhase) {
  const canvasRef = useRef(null)
  const wrapRef = useRef(null)
  const chromeRef = useRef(null)
  const landscapeReady = useRef(false)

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
      // 画布使用设计坐标，文字按钮使用 CSS 像素，两者共用弧线的端点和中线。
      const chrome = chromeRef.current
      const unit = vh / layout.h
      const bottomInset = chrome.clientHeight - wrap.offsetTop - vh
      chrome.style.setProperty('--gauge-half', `${layout.gaugeWidth * unit / 2}px`)
      chrome.style.setProperty('--gauge-bottom', `${layout.gaugeBottom * unit + bottomInset}px`)
      const scale = Math.min(dpr, 4096 / Math.max(vw, vh), Math.sqrt(8_000_000 / (vw * vh)))
      canvas.width = Math.max(1, Math.floor(vw * scale))
      canvas.height = Math.max(1, Math.floor(vh * scale))
      ctx.setTransform(canvas.width / layout.w, 0, 0, canvas.height / layout.h, 0, 0)
      S.lastPtrAngle = null
      S.spinQueue = []
      drawFrame(ctx, S, landscapeReady.current)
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

  return { canvasRef, wrapRef, chromeRef, landscapeReady }
}
