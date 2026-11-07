import { useEffect, useLayoutEffect, useRef } from 'react'
import { createWaterside } from '../game/draw/waterside.js'

const FRAME_MS = 1000 / 24

export default function Landscape({ readyRef, game, active = true }) {
  const layer = useRef(null)
  const paint = useRef(null)
  const time = useRef(0)

  useLayoutEffect(() => {
    const canvas = layer.current
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return
    function resize() {
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || !h) return
      // 给前景的输入和物理模拟留出帧预算，背景独立限制像素数。
      const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2_000_000 / (w * h)), 4096 / Math.max(w, h))
      const width = Math.max(1, Math.round(w * scale))
      const height = Math.max(1, Math.round(h * scale))
      if (paint.current && canvas.width === width && canvas.height === height) return
      canvas.width = width
      canvas.height = height
      paint.current = createWaterside(ctx)
      paint.current(time.current, game)
      if (readyRef) readyRef.current = true
    }
    resize()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
    observer?.observe(canvas)
    window.addEventListener('resize', resize)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      paint.current = null
      if (readyRef) readyRef.current = false
    }
  }, [game, readyRef])

  // 同一个状态对象可开始新一局。减少动态效果时也要更新开场景色。
  useLayoutEffect(() => {
    if (game && active) paint.current?.(time.current, game)
  }, [game, game?.mod, active])

  useEffect(() => {
    if (!active) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame, last, next
    function animate(now) {
      if (now >= next) {
        time.current += Math.min(.1, (now - last) / 1000)
        last = now
        next = now + FRAME_MS - (now - next) % FRAME_MS
        paint.current?.(time.current, game)
      }
      frame = requestAnimationFrame(animate)
    }
    function sync() {
      cancelAnimationFrame(frame)
      if (motion.matches || document.hidden) return
      last = next = performance.now()
      frame = requestAnimationFrame(animate)
    }
    sync()
    motion.addEventListener?.('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener?.('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [active, game])

  return <canvas ref={layer} className="landscape-art" aria-hidden="true" />
}
