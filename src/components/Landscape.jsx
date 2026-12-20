import { useContext, useEffect, useLayoutEffect, useRef } from 'react'
import { captureLandscape, dissolveLandscape, LandscapeFrame } from './landscapeBlend.js'
import { createWaterside } from '../game/draw/waterside.js'
import { createWorldClock } from '../game/environment/worldClock.js'
import { createChronicleClock } from '../game/environment/chronicle.js'
import { inheritanceAt } from '../game/environment/inheritance.js'

const FRAME_MS = 1000 / 24

export default function Landscape({ readyRef, fieldRef, game, portrait, momentRef, quiet = !!game && game.mode !== 'leisure', preview = quiet, timeline = null, active = true }) {
  const layer = useRef(null)
  const cover = useRef(null)
  const sharedFrame = useContext(LandscapeFrame)
  const paint = useRef(null)
  const world = useRef(null)
  const time = useRef(0)
  const clock = useRef(0)
  const air = useRef({ time: 0, travel: 0 })

  const daily = !!game?.leisure
  const staticEnv = daily ? null : game?.environment
  const onSampleRef = useRef(timeline?.onSample)
  onSampleRef.current = timeline?.onSample
  const timelineSeed = timeline?.seed ?? null
  const timelineAnchor = timeline?.anchor ?? 0
  const timelineSeekId = timeline?.seekId ?? 0
  const timelineSpeed = timeline ? (timeline.paused ? 0 : timeline.speed) : 1
  const speedRef = useRef(timelineSpeed)
  speedRef.current = timelineSpeed
  const forceSample = useRef(false)

  useLayoutEffect(() => {
    const canvas = layer.current
    const overlay = cover.current
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return
    const view = { top: 0, height: 1, quiet, air: air.current }
    if (!game || daily) {
      world.current = !game && timelineSeed != null
        ? createChronicleClock(timelineSeed, timelineAnchor, clock.current)
        : createWorldClock(daily ? false : preview, clock.current)
      if (momentRef) momentRef.current = () => world.current?.moment?.(clock.current) ?? null
      // 首页原画和岸景读取同一帧年历；闲甩对局沿用逐日观景并同步当前环境。
      view.year = () => {
        const scene = world.current.at(clock.current)
        if (daily) game.environment = scene
        if (portrait) {
          const owner = inheritanceAt(scene.worldDay)
          portrait.current.owner = owner
          if (quiet) portrait.current.paint?.(owner)
        }
        return scene
      }
      if (!game && timelineSeed != null) {
        let lastReport = -1
        // 在 waterside.js 完成 prepareStormStory / fishing / chairVisit 后采样，确保文案与画面一致。
        view.sample = scene => {
          const now = performance.now()
          if (forceSample.current || lastReport < 0 || now - lastReport >= 300) {
            forceSample.current = false
            lastReport = now
            onSampleRef.current?.(scene)
          }
        }
      }
      if (document.hidden) world.current.stop(clock.current)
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
      // 对局给物理与输入留出帧预算，纯风景放宽像素上限以提升高分屏细节锐度。
      const pixelCap = !game && !quiet ? 3_600_000 : 2_000_000
      const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(pixelCap / (w * h)), 4096 / Math.max(w, h))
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
      if (momentRef) momentRef.current = null
      world.current?.stop(clock.current)
      world.current = null
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      paint.current = null
      if (readyRef) readyRef.current = false
    }
  }, [game, staticEnv, daily, readyRef, fieldRef, quiet, preview, timelineSeed, sharedFrame, portrait, momentRef])

  // 拖动滑块或点击刻度时原地 seek，不销毁画布也不丢弃岸景离屏缓存。
  useEffect(() => {
    if (game || timelineSeed == null || !world.current?.seek) return
    world.current.seek(timelineAnchor, clock.current)
    forceSample.current = true
    paint.current?.(time.current, game)
  }, [game, timelineSeed, timelineAnchor, timelineSeekId])

  useEffect(() => {
    if (!active) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame, last, next
    function animate(now) {
      if (now >= next) {
        const scale = speedRef.current
        const dt = Math.min(.1, (now - last) / 1000)
        last = now
        next = now + FRAME_MS - (now - next) % FRAME_MS
        if (scale > 0) {
          // 纪年模式暂停时真正定格；高倍速下年历按真实倍速推进，渲染时钟封顶 2.5× 以避免频闪与云层逐帧重算。
          clock.current += dt * scale
          time.current += dt * Math.min(scale, 2.5)
          paint.current?.(time.current, game)
        }
      }
      frame = requestAnimationFrame(animate)
    }
    function stop() {
      cancelAnimationFrame(frame)
      world.current?.stop(clock.current)
    }
    function sync() {
      if (document.hidden) return stop()
      cancelAnimationFrame(frame)
      if (world.current?.resume(clock.current)) {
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
