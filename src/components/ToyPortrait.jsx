import { useEffect, useRef, useState } from 'react'
import { createCicadaVoice } from '../audio/cicadaVoice.js'
import { clamp } from '../game/utils.js'
import cicada from '../assets/cicada.webp'

// Keep the preview independent of the game clock, score and saved progress.
export default function ToyPortrait({ soundOn }) {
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
    for (const prop of ['--dx', '--dy', '--tilt']) current.el.style.removeProperty(prop)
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
      voice.current?.set(speed, false)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        voice.current?.set(0, true)
        timer.current = setTimeout(silence, 120)
      }, 230)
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
      drag.current = { id: e.pointerId, el, x: e.clientX, y: e.clientY, w: rect.width, t: e.timeStamp }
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
    const el = e.currentTarget
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    el.style.setProperty('--dx', clamp(dx, -d.w * .8, d.w * .8) + 'px')
    el.style.setProperty('--dy', clamp(dy, -d.w * .38, d.w * .38) + 'px')
    el.style.setProperty('--tilt', clamp(dx * .1, -16, 16) + 'deg')
    if (e.timeStamp - d.t > 45) {
      sing(clamp(Math.hypot(dx - (d.dx || 0), dy - (d.dy || 0)) / d.w * 3, .14, .7))
      Object.assign(d, { t: e.timeStamp, dx, dy })
    }
  }
  return (
    <div className="toy-stage">
      <svg className="breeze" viewBox="0 0 660 230" fill="none" aria-hidden="true">
        <path d="M180 199C-32 190 -37 122 151 74C-15 127 -21 175 180 199M410 191C672 152 720 -13 523 61C703 -23 706 157 410 191" fill="#fffbe1"/>
        <path d="M21 167Q-19 121 156 72M362 201C580 164 699 58 614 47" stroke="#fff" strokeWidth="2" strokeDasharray="68 6 24 2"/>
      </svg>
      <button type="button" className="home-toy" aria-label="逗逗竹知了" title="点按听蝉鸣，按住拖动"
        onPointerDown={press} onPointerMove={move} onPointerUp={release}
        onLostPointerCapture={release} onPointerCancel={release}
        onClick={e => { if (!e.detail) { setChirps(n => n + 1); sing(.48) } }}>
        <span className="toy-move">
          <img src={cicada} alt="" draggable="false" fetchpriority="high" />
          {chirps > 0 && <span key={chirps} className="chirp" aria-hidden="true">{['哇哇', '哇～', '嘎哇'][chirps % 3]}</span>}
        </span>
      </button>
    </div>
  )
}
