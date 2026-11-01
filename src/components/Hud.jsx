import { memo, useId } from 'react'

// The lacquer, inlay and mirrored carvings stay still while the numbers change.
const ScoreFrame = memo(function ScoreFrame() {
  const id = useId()
  const gold = `url(#${id}-gold)`
  return (
    <svg className="hud-frame" viewBox="0 0 720 140" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-gold`} x2="0" y2="1">
          <stop stopColor="#fffde0" />
          <stop offset=".13" stopColor="#ffcf4d" />
          <stop offset=".29" stopColor="#b65b0b" />
          <stop offset=".47" stopColor="#ffdd70" />
          <stop offset=".56" stopColor="#ffefa5" />
          <stop offset=".78" stopColor="#d87a0c" />
          <stop offset=".95" stopColor="#ffcd43" />
          <stop offset="1" stopColor="#ffeca2" />
        </linearGradient>
        <linearGradient id={`${id}-jade`} x2="0" y2="1">
          <stop stopColor="#031c15" />
          <stop offset=".22" stopColor="#06503d" />
          <stop offset=".52" stopColor="#00342a" />
          <stop offset=".85" stopColor="#012820" />
          <stop offset="1" stopColor="#0b5337" />
        </linearGradient>
        <pattern id={`${id}-brocade`} width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M15 0 30 15 15 30 0 15ZM15 5 25 15 15 25 5 15ZM15 9l6 6-6 6-6-6Z"
            fill="none" stroke="#7bd68c" strokeOpacity=".08" />
        </pattern>
        <path id={`${id}-panel`} d="M81 24H639Q655 24 662 39H686Q699 39 703 52Q715 56 715 67V79Q715 88 703 92Q700 105 686 105H662Q655 118 639 118H81Q65 118 58 105H34Q20 105 17 92Q5 88 5 79V67Q5 56 17 52Q21 39 34 39H58Q65 24 81 24Z" />
        <g id={`${id}-trim`}>
          <path d="M102 30H84Q67 30 63 45H48Q28 45 28 66H12M28 66V58H20V66"
            fill="none" stroke={gold} strokeWidth="2.5" />
          <path d="M29 94Q50 62 78 54M42 77Q45 78 55 85M53 68Q62 66 75 70"
            fill="none" stroke="#f7ce63" strokeWidth="1.4" />
          <path fill={gold} d="M51 70Q60 49 88 51Q73 54 51 70ZM60 67Q80 63 102 83Q79 71 60 67ZM51 71Q63 77 65 99Q60 84 51 71ZM43 78Q41 60 34 58Q41 68 43 78ZM38 84Q25 70 22 75Q31 78 38 84Z" />
          <path fill={gold} stroke="#7b3503" strokeWidth="2" d="M315 121Q301 135 280 122Q271 121 266 116C252 117 251 96 269 96C274 78 296 79 304 96Z" />
          <path d="M264 105C262 98 273 97 277 103C275 86 295 83 300 102M300 119C288 127 272 113 281 104C287 97 297 104 292 110Q290 113 286 110"
            fill="none" stroke="#ac540a" strokeWidth="5" strokeLinecap="round" />
          <path d="M264 103C262 96 273 95 277 101C275 84 295 81 300 100M300 117C288 125 272 111 281 102C287 95 297 102 292 108Q290 111 286 108"
            fill="none" stroke="#fff3a5" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      </defs>
      <g strokeLinejoin="round">
        <use href={`#${id}-panel`} fill={`url(#${id}-jade)`} stroke="#642c09" strokeWidth="11" />
        <use href={`#${id}-panel`} fill={`url(#${id}-brocade)`} stroke={gold} strokeWidth="8.5" />
        <use href={`#${id}-panel`} fill="none" stroke="#8b4005" strokeWidth="4" />
        <use href={`#${id}-panel`} fill="none" stroke={gold} strokeWidth="1.6" />
        <use href={`#${id}-trim`} />
        <use href={`#${id}-trim`} transform="translate(720 0) scale(-1 1)" />
      </g>
    </svg>
  )
})

function Trophy() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 28" className="hud-trophy">
      <path d="M7 4H2Q2 16 12 16M25 4H30Q30 16 20 16M16 15V25" fill="none" stroke="#ffe997" strokeWidth="2.6" />
      <path d="M6 1H26C26 12 22 19 16 19S6 12 6 1M12 22H20L24 27H8Z" fill="#ffb30f" />
      <path d="M6 2H26M9 4Q10 12 14 15M9 26H23" fill="none" stroke="#fff7ca" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export default function Hud({ hud, best }) {
  const endless = hud.mode === 'endless'
  return (
    <header className={`hud${hud.fever ? ' hud--fever' : ''}`}>
      <ScoreFrame />
      <div className="hud-item">
        <span className="hud-label">得分{hud.combo >= 2 && <small>×{Math.min(hud.combo, 15)}</small>}</span>
        <strong className="hud-value">{hud.score}</strong>
      </div>
      <div className="hud-clock" role="timer" data-urgent={!endless && hud.time <= 10}
        aria-label={`${endless ? '存活' : '剩余'} ${hud.time} 秒`}>
        <span data-digits={String(hud.time).length}>{hud.time}<small>s</small></span>
      </div>
      <div className="hud-item">
        <span className="hud-label"><Trophy />最高</span>
        <strong className="hud-value">{best}</strong>
      </div>
      {hud.shield && <span className="hud-shield">护盾</span>}
    </header>
  )
}
