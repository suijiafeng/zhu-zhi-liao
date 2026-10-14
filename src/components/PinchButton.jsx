import ActionIcon from './ActionIcon.jsx'

export default function PinchButton({ onDown, onUp, practice }) {
  return (
    <button
      type="button"
      className="pinch-btn"
      aria-label="掐线消音"
      data-practice-ready={practice?.pinchReady}
      data-practice-held={practice?.pinched}
      style={practice ? { '--pinch-progress': `${practice.progress * 100}%` } : undefined}
      onPointerDown={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onDown()
      }}
      onPointerUp={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onUp()
      }}
      onPointerLeave={onUp}
      onPointerCancel={onUp}
    >
      <ActionIcon action="pinch" />
      <span className="pinch-btn__main">掐线</span>
      <span className="pinch-btn__sub">空格</span>
    </button>
  )
}
