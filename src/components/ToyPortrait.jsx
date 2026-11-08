import { useEffect, useRef, useState } from 'react'
import { createCicadaVoice } from '../audio/cicadaVoice.js'
import { clamp } from '../game/utils.js'
import { useHomeToy } from './useHomeToy.js'
import wand from '../assets/hand.webp'
import cicada from '../assets/cicada.webp'

// Keep the preview independent of the game clock, score and saved progress.
export default function ToyPortrait({ soundOn }) {
  const [stage, swing] = useHomeToy()
  const voice = useRef(null)
  const drag = useRef(null)
  const timer = useRef(null)
  const [chirps, setChirps] = useState(0)

  const silence = () => {
    clearTimeout(timer.current)
    voice.current?.stop()
    voice.current = null
  }
  const release = (e) => {
    const current = drag.current
    if (!current || (e.pointerId != null && e.pointerId !== current.id)) return
    drag.current = null
    current.el.removeAttribute('data-held')
    swing.current?.release()
  }
  useEffect(() => {
    if (!soundOn) silence()
    window.addEventListener('blur', silence)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('blur', silence)
      window.removeEventListener('blur', release)
      silence()
    }
  }, [soundOn])

  const sing = (speed) => {
    if (!soundOn) return
    try {
      voice.current ??= createCicadaVoice()
      voice.current?.chirp(speed)
      clearTimeout(timer.current)
      timer.current = setTimeout(silence, 500)
    } catch {
      silence()
    }
  }
  const press = (e) => {
    if (!e.isPrimary || e.button !== 0 || drag.current) return
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    try {
      el.setPointerCapture(e.pointerId)
      drag.current = { id: e.pointerId, el, x: e.clientX, y: e.clientY, w: rect.width, t: e.timeStamp, angle: swing.current.hold() }
      el.setAttribute('data-held', '')
    } catch {
      // The tap still chirps if the browser has already released the pointer.
      drag.current = null
    }
    setChirps(n => n + 1)
    sing(.3 + (chirps % 3) * .13)
  }
  const move = (e) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    swing.current.pull(d.angle, dx, dy)
    if (e.timeStamp - d.t > 245) {
      sing(clamp(Math.hypot(dx - (d.dx || 0), dy - (d.dy || 0)) / d.w * 2, .24, .7))
      Object.assign(d, { t: e.timeStamp, dx, dy })
    }
  }
  return (
    <div className="toy-stage" ref={stage}>
      <img className="wand" src={wand} width="1024" height="1536" alt="" draggable="false"/>
      <div className="pendulum">
        <span className="tether" aria-hidden="true"/>
        <button type="button" className="home-toy" aria-label="逗逗竹知了" title="点按听蝉鸣，按住拖动"
          onPointerDown={press} onPointerMove={move} onPointerUp={release}
          onLostPointerCapture={release} onPointerCancel={release}
          onClick={e => { if (!e.detail) { setChirps(n => n + 1); sing(.48); swing.current.release() } }}>
          <img src={cicada} alt="" draggable="false" fetchpriority="high" />
          {chirps > 0 && <span key={chirps} className="chirp" aria-hidden="true">{['哇哇', '哇～', '嘎哇'][chirps % 3]}</span>}
        </button>
      </div>
    </div>
  )
}
