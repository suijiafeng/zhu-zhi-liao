export default function FlyButton({ onFly, ready, charge, catchStage, catchBonus }) {
  const percent = Math.min(100, Math.max(0, Math.floor(charge)))
  const enabled = ready || catchBonus > 0
  const label = catchStage === 'caught' ? '接住' : catchStage ? '接蝉' : '放飞'
  const hint = catchStage === 'caught' ? '已接住竹蝉'
    : catchStage === 'waiting' ? '等光点进绿区再接蝉'
    : catchBonus ? `接蝉，加 ${catchBonus} 分`
    : ready ? '放飞' : `放飞充能 ${percent}%`
  return (
    <button
      type="button"
      className="play-action fly-btn"
      data-catch={catchStage}
      aria-label={hint}
      aria-keyshortcuts="F"
      title={enabled ? `${hint}（F）` : hint}
      disabled={!enabled}
      onClick={(e) => { if (e.detail === 0 && enabled) onFly() }}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        if (enabled) onFly()
      }}
    >
      {catchStage ? (
        <span className="action-label">{label}{catchBonus > 0 && <small>+{catchBonus}</small>}</span>
      ) : (
        <>
          <svg className="action-art" viewBox="0 0 32 32" aria-hidden="true">
            <g transform="rotate(26 16 16)">
              <path d="M15 18C14 11 6 4 3 5C0 6 2 14 5 16Q8 19 15 18ZM17 18C18 11 26 4 29 5C32 6 30 14 27 16Q24 19 17 18Z" fill="#fffbe226"/>
              <path d="M15 18C11 26 5 24 4 22Q3 20 6 17M17 18C21 26 27 24 28 22Q29 20 26 17M5 9Q8 15 14 17M27 9Q24 15 18 17"/>
              <path strokeWidth="2.7" d="M16 14V25"/>
            </g>
          </svg>
          {percent > 0 && (
            <svg className="action-ring" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="48" pathLength="100" strokeDasharray={`${percent} 100`} />
            </svg>
          )}
        </>
      )}
    </button>
  )
}
