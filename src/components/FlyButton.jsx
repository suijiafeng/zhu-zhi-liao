import { useId } from 'react'

function Wings() {
  const id = useId()
  return (
    <svg className="action-art" viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor="#fffac0" />
          <stop offset=".3" stopColor="#ffd52a" />
          <stop offset=".75" stopColor="#ffab00" />
          <stop offset="1" stopColor="#fff669" />
        </linearGradient>
        <g id={`${id}-wing`} fill={`url(#${id})`} stroke="#9f4102" strokeWidth=".7" strokeLinejoin="round">
          <path d="M50 85C47 66 36 73 23 65Q24 72 32 74Q45 75 50 85Z" />
          <path d="M49 85C42 74 36 77 27 73Q30 78 36 79Q45 79 49 85Z" />
          <path d="M48 85C42 79 38 82 32 79Q35 85 42 82L47 85Z" />
          <path d="M48 78C43 70 35 74 25 68" fill="none" stroke="#fff4a3" strokeWidth="1.1" />
        </g>
      </defs>
      <use href={`#${id}-wing`} />
      <use href={`#${id}-wing`} transform="translate(100 0) scale(-1 1)" />
      <path fill="#fff284" d="m50 81 2 3-2 3-2-3Z" />
    </svg>
  )
}

export default function FlyButton({ onFly, ready = true, charge = 0 }) {
  const percent = Math.min(100, Math.max(0, Math.floor(charge)))
  return (
    <button
      type="button"
      className="play-action fly-btn"
      aria-label={ready ? '放飞' : `放飞充能 ${percent}%`}
      aria-keyshortcuts="F"
      title={ready ? '放飞（F）' : '稳住绿区，蓄满后放飞'}
      disabled={!ready}
      onClick={(e) => { if (e.detail === 0 && ready) onFly() }}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        if (ready) onFly()
      }}
    >
      <span className="action-label">放飞</span>
      {ready ? <Wings /> : (
        <>
          <span className="fly-charge">{percent}%</span>
          <svg className="action-ring" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="48" pathLength="100" strokeDasharray={`${percent} 100`} />
          </svg>
        </>
      )}
    </button>
  )
}
