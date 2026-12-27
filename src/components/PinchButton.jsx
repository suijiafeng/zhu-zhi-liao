import { useId } from 'react'
import { releasedPrimaryDuringChord } from '../game/clock.js'

function Knot() {
  const id = useId()
  return (
    <svg className="action-art" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#ffffb4" />
          <stop offset=".32" stopColor="#ffba1a" />
          <stop offset=".6" stopColor="#fff187" />
          <stop offset="1" stopColor="#d47904" />
        </linearGradient>
        <path id={`${id}-loops`} d="M50 80 42 72C38 68 44 64 47 67L56 76C60 80 55 83 52 80L48 76C43 71 29 66 29 75C29 84 43 79 48 74L56 66C60 63 63 69 60 72L50 81 40 71M50 70 47 67C41 60 56 58 53 66L45 75C41 79 46 83 49 80L54 75C61 70 71 69 71 75C71 83 58 79 53 74Z" />
      </defs>
      <g strokeLinecap="round" strokeLinejoin="round" fill="none">
        <use href={`#${id}-loops`} stroke="#7a3405" strokeWidth="3.25" />
        <use href={`#${id}-loops`} stroke={`url(#${id})`} strokeWidth="2.1" />
        <use href={`#${id}-loops`} stroke="#fff8af" strokeWidth=".62" transform="translate(0 -.38)" />
        <path d="M50 84Q46 89 45 97Q50 100 55 97Q54 89 50 84Z" fill={`url(#${id})`} stroke="#914b00" />
        <path d="M49 88 47 97M50 88V98M51 88 53 97" stroke="#fff388" strokeWidth="1.1" />
        <circle cx="50" cy="84" r="2.6" fill={`url(#${id})`} stroke="#a33e00" />
      </g>
    </svg>
  )
}

export default function PinchButton({ held, onDown, onUp, practice }) {
  return (
    <button
      type="button"
      className="play-action pinch-btn"
      aria-label="掐线消音"
      aria-pressed={held}
      aria-keyshortcuts="Space"
      title="按住掐线消音（空格）"
      data-practice-ready={practice?.pinchReady}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        try {
          e.currentTarget.setPointerCapture?.(e.pointerId)
        } catch {
          // Pointer leave/up also releases an uncaptured press.
        }
        onDown(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (releasedPrimaryDuringChord(e)) onUp(e.pointerId)
      }}
      onPointerUp={(e) => onUp(e.pointerId)}
      onPointerLeave={(e) => { if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) onUp(e.pointerId) }}
      onLostPointerCapture={(e) => onUp(e.pointerId)}
      onPointerCancel={(e) => onUp(e.pointerId)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.repeat) onDown('Enter') }}
      onKeyUp={(e) => { if (e.key === 'Enter') onUp('Enter') }}
      onBlur={() => onUp('Enter')}
    >
      <span className="action-label">掐线</span>
      <Knot />
      {practice && (
        <svg className="action-ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="48" pathLength="100" strokeDasharray={`${practice.progress * 100} 100`} />
        </svg>
      )}
    </button>
  )
}
