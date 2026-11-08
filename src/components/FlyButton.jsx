import ChargeArc from './ChargeArc.jsx'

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
      <span>{label}{catchBonus > 0 && <small>+{catchBonus}</small>}</span>
      {!catchStage && <ChargeArc percent={percent} />}
    </button>
  )
}
