import ChargeArc from './ChargeArc.jsx'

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
      onPointerUp={(e) => onUp(e.pointerId)}
      onPointerLeave={(e) => { if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) onUp(e.pointerId) }}
      onLostPointerCapture={(e) => onUp(e.pointerId)}
      onPointerCancel={(e) => onUp(e.pointerId)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === 'Enter' && !e.repeat) onDown('Enter') }}
      onKeyUp={(e) => { if (e.key === 'Enter') onUp('Enter') }}
      onBlur={() => onUp('Enter')}
    >
      掐线
      {practice && <ChargeArc percent={practice.progress * 100} />}
    </button>
  )
}
