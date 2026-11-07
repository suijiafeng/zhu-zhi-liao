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
      <svg className="action-art" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M2 7Q9 10 16 7T30 7" strokeDasharray="9 9 12"/>
        <path d="M9 28C9 24 4 22 4 16C4 13 6 10 9 8L13 5Q15 4 16 6Q17 7 15 9L11 13Q9 16 12 17L17 12Q19 10 21 12L22 13Q25 13 25 16Q28 17 27 20L22 28" fill="#ffffff13"/>
        <path d="M21.7 13.5 18.8 17M25 16 22 19.5M12 17Q16 18 16 22"/>
      </svg>
      {practice && (
        <svg className="action-ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="48" pathLength="100" strokeDasharray={`${practice.progress * 100} 100`} />
        </svg>
      )}
    </button>
  )
}
