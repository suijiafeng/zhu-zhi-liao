import { useEffect, useRef } from 'react'
import { drawWaterside, skyBehindFlock } from '../game/draw/waterside.js'
import summer from '../assets/summer.webp'
import summerPortrait from '../assets/summer-portrait.webp'
import evening from '../assets/night.webp'
import eveningPortrait from '../assets/night-portrait.webp'

export default function Landscape({ night = false, loadedRef, game, active = true }) {
  const image = useRef(null)
  const layer = useRef(null)

  useEffect(() => {
    if (!active) return
    const canvas = layer.current
    const img = image.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame
    let sky
    let last = -Infinity
    const start = performance.now()
    const paint = now => {
      // 小景只需 24 帧，对局里直接沿用模拟时间。
      if (now - last >= 1000 / 24) {
        const t = game ? game.tick / 60 : (now - start) / 1000
        const alert = game?.flight ? 1 : Math.min(1, (game?.speed ?? 0) / .35)
        drawWaterside(ctx, sky, t, night, alert)
        last = now
      }
      frame = requestAnimationFrame(paint)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      canvas.width = 0
      if (motion.matches || !img.naturalWidth || !img.complete) return
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      sky = skyBehindFlock(img)
      last = -Infinity
      frame = requestAnimationFrame(paint)
    }
    img.addEventListener('load', sync)
    img.addEventListener('error', sync)
    motion.addEventListener?.('change', sync)
    sync()
    return () => {
      cancelAnimationFrame(frame)
      img.removeEventListener('load', sync)
      img.removeEventListener('error', sync)
      motion.removeEventListener?.('change', sync)
    }
  }, [night, active, game])

  function setReady(img, ready) {
    if (loadedRef) loadedRef.current = ready
    img.hidden = !ready
  }

  return (
    <div className="landscape-art" aria-hidden="true">
      <picture>
        <source media="(orientation: portrait)" srcSet={night ? eveningPortrait : summerPortrait} />
        <img ref={image} alt="" draggable="false" fetchpriority="high" src={night ? evening : summer}
          onLoad={e => setReady(e.currentTarget, true)}
          onError={e => setReady(e.currentTarget, false)} />
      </picture>
      <canvas ref={layer} hidden={!active} />
    </div>
  )
}
