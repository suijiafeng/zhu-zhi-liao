import ActionIcon from './ActionIcon.jsx'

export default function FlyButton({ onFly }) {
  return (
    <button
      type="button"
      className="fly-btn"
      aria-label="放飞"
      onClick={(e) => { if (e.detail === 0) onFly() }}
      onPointerDown={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onFly()
      }}
    >
      <ActionIcon action="fly" />
      <span className="fly-btn__main">放飞</span>
      <span className="fly-btn__sub">F</span>
    </button>
  )
}
