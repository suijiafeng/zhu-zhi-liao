export default function Hud({ hud }) {
  const endless = hud.mode === 'endless'
  const time = `${Math.floor(hud.time / 60)}:${String(hud.time % 60).padStart(2, '0')}`
  return (
    <header className={`hud${hud.fever ? ' hud--fever' : ''}`}>
      <div className="hud-points">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path fill="currentColor" d="M16 1C17 11 20 14 30 16C20 17 17 21 16 31C14 21 11 17 2 16C11 14 14 11 16 1"/>
        </svg>
        <strong aria-label={`得分 ${hud.score}`}>{hud.score}</strong>
        {endless && (
          <div className="hud-crowd" role="meter" aria-label="欢呼度" aria-valuenow={hud.crowd}
            aria-valuemin="0" aria-valuemax="100" data-low={hud.crowdLow}>
            <i style={{ width: hud.crowd + '%' }} />
          </div>
        )}
        <div className="hud-rewards">
          {hud.combo >= 2 && <span key={Math.floor(hud.combo / 6)}>{hud.combo} 连击</span>}
          {hud.shield && <span className="hud-shield">护盾</span>}
          {hud.fever && <span className="hud-fever">狂欢 {hud.feverSeconds}s</span>}
        </div>
      </div>
      <div className="hud-clock" role="timer" data-urgent={!endless && hud.time <= 10}
        aria-label={`${endless ? '存活' : '剩余'} ${hud.time} 秒`}>
        <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
          <circle cx="16" cy="17" r="11"/><path d="M16 10v7l4 2M13 2h6"/>
        </svg>
        {time}
      </div>
    </header>
  )
}
