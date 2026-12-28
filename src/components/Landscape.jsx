import { useContext, useEffect, useLayoutEffect, useRef } from 'react'
import { captureLandscape, dissolveLandscape, LandscapeFrame } from './landscapeBlend.js'
import { createWaterside } from '../game/draw/waterside.js'
import { createWorldClock } from '../game/environment/worldClock.js'
import { createChronicleClock } from '../game/environment/chronicle.js'
import { inheritanceAt } from '../game/environment/inheritance.js'

const FRAME_MS = 1000 / 24

export default function Landscape({ readyRef, fieldRef, game, portrait, quiet = !!game && game.mode !== 'leisure', preview = quiet, timeline = null, active = true }) {
  const layer = useRef(null)
  const cover = useRef(null)
  const sharedFrame = useContext(LandscapeFrame)
  const paint = useRef(null)
  const world = useRef(null)
  const time = useRef(0)
  const air = useRef({ time: 0, travel: 0 })

  const daily = !!game?.leisure
  const staticEnv = daily ? null : game?.environment
  const onSampleRef = useRef(timeline?.onSample)
  onSampleRef.current = timeline?.onSample
  const timelineSeed = timeline?.seed ?? null
  const timelineAnchor = timeline?.anchor ?? null
  const timelineSpeed = timeline ? (timeline.paused ? 0 : timeline.speed) : null

  useLayoutEffect(() => {
    const canvas = layer.current
    const overlay = cover.current
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return
    const view = { top: 0, height: 1, quiet, air: air.current }
    if (!game || daily) {
      world.current = !game && timelineSeed != null
        ? createChronicleClock(timelineSeed, timelineAnchor, time.current, timelineSpeed)
        : createWorldClock(daily ? false : preview, time.current)
      // 首页原画和岸景读取同一帧年历；闲甩对局沿用逐日观景并同步当前环境。
      let lastReport = -1
      view.year = t => {
        const scene = world.current.at(t)
        if (daily) game.environment = scene
        if (!game && timelineSeed != null && (lastReport < 0 || Math.abs(t - lastReport) >= .35)) {
          lastReport = t
          onSampleRef.current?.(scene)
        }
        if (portrait) {
          const owner = inheritanceAt(scene.worldDay)
          portrait.current.owner = owner
          if (quiet) portrait.current.paint?.(owner)
        }
        return scene
      }
      if (document.hidden) world.current.stop(time.current)
      if (!game && quiet && portrait) {
        view.ownerOnBank = visible => canvas.parentElement.toggleAttribute('data-owner-on-bank', visible)
      }
      let last, night
      view.light = darkness => {
        const shade = Math.round(darkness * 40) / 40
        if (night !== (darkness >= .5)) {
          night = darkness >= .5
          canvas.parentElement.dataset.night = String(night)
        }
        if (last === shade) return
        canvas.parentElement.style.setProperty('--shade', shade)
        last = shade
      }
    }
    function resize() {
      const { clientWidth: w, clientHeight: h } = canvas
      if (!w || !h) return
      const field = fieldRef?.current
      if (field) {
        view.top = field.offsetTop / h
        view.height = field.clientHeight / h
      }
      // 给前景的输入和物理模拟留出帧预算，背景独立限制像素数。
      const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2_000_000 / (w * h)), 4096 / Math.max(w, h))
      const width = Math.max(1, Math.round(w * scale))
      const height = Math.max(1, Math.round(h * scale))
      if (paint.current && canvas.width === width && canvas.height === height) return
      canvas.width = width
      canvas.height = height
      paint.current = createWaterside(ctx, view)
      paint.current(time.current, game)
      if (readyRef) readyRef.current = true
    }
    resize()
    if (sharedFrame?.current) {
      dissolveLandscape(overlay, sharedFrame.current)
      sharedFrame.current = null
    }
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
    observer?.observe(canvas)
    if (fieldRef?.current) observer?.observe(fieldRef.current)
    window.addEventListener('resize', resize)
    return () => {
      if (sharedFrame && paint.current) sharedFrame.current = captureLandscape(canvas, overlay)
      world.current?.stop(time.current)
      world.current = null
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      paint.current = null
      if (readyRef) readyRef.current = false
    }
  }, [game, staticEnv, daily, readyRef, fieldRef, quiet, preview, timelineSeed, timelineAnchor, sharedFrame, portrait])

  useEffect(() => {
    if (!game && timelineSeed != null) world.current?.setSpeed?.(timelineSpeed, time.current)
  }, [game, timelineSeed, timelineSpeed])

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
    function stop() {
      cancelAnimationFrame(frame)
      world.current?.stop(time.current)
    }
    function sync() {
      if (document.hidden) return stop()
      cancelAnimationFrame(frame)
      if (world.current?.resume(time.current)) {
        const previous = captureLandscape(layer.current, cover.current)
        paint.current?.(time.current)
        dissolveLandscape(cover.current, previous)
      }
      if (motion.matches) return
      last = next = performance.now()
      frame = requestAnimationFrame(animate)
    }
    sync()
    motion.addEventListener?.('change', sync)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('pagehide', stop)
    window.addEventListener('pageshow', sync)
    return () => {
      cancelAnimationFrame(frame)
      motion.removeEventListener?.('change', sync)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('pagehide', stop)
      window.removeEventListener('pageshow', sync)
    }
  }, [active, game])

  return <>
    <canvas ref={layer} className="landscape-art" aria-hidden="true" />
    <div ref={cover} className="landscape-cover" aria-hidden="true" />
  </>
}
