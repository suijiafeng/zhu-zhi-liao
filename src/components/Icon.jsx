const marks = {
  sound: <><path d="M3 9v6h4l5 4V5L7 9Z" fill="currentColor"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></>,
  muted: <><path d="M3 9v6h4l5 4V5L7 9Z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/></>,
  help: <path d="M7.4 7c.1-5.5 9.6-5.6 9.3-.2-.2 3.6-4.6 3.6-4.6 7.4M12 19.6h.01" strokeWidth="3.3"/>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  pause: <path d="M8.5 5v14m7-14v14" strokeWidth="4"/>,
  cicada: <g strokeWidth="1.2">
    <path d="M8 5Q12 2 16 5L15 9 12 11 9 9ZM9 7H15M9 6 5 3M15 6 19 3M9 9Q0 13 6 22L11 11M15 9Q24 13 18 22L13 11M9 16 12 21 15 16M9 13Q5 13 5 18M15 13Q19 13 19 18"/>
  </g>,
  trophy: <g stroke="#753307" strokeWidth=".85">
    <path d="M6 5H1Q1 14 9 14M18 5H23Q23 14 15 14" strokeWidth="1.7"/>
    <path d="M6 5H1Q1 14 9 14M18 5H23Q23 14 15 14" stroke="#ffca30" strokeWidth=".7"/>
    <path d="M5 4H19Q19 13 13 15V18L17 20H7L11 18V15Q5 13 5 4Z" fill="#db7905"/>
    <path d="M6 5Q6 13 12 13Q15 13 16 6Z" fill="#ffbe05" stroke="none"/>
    <path d="M7 6Q7 10 10 11" stroke="#fffbd0" strokeWidth="1.3"/>
    <ellipse cx="12" cy="4.1" rx="7" ry="1.3" fill="#fff8ac"/>
    <path d="M7 21H17" strokeWidth="1.6"/>
  </g>,
  book: <g transform="rotate(-16 12 12)" stroke="#4c310c" strokeWidth=".7">
    <rect x="4.5" y="4" width="16" height="18" rx="1.6" fill="#074247"/>
    <rect x="4" y="3" width="16" height="18" rx="1.4" fill="#ffecbc"/>
    <rect x="3" y="2" width="16" height="17" rx="1.3" fill="#145c62"/>
    <path d="M6 2V19M4 4H7M4 9H7M4 14H7M4 17H7" stroke="#f0c668"/>
    <path d="M13 4H17V14H13Z" fill="#fff1c5"/>
    <path d="M14 6H16M14 8H16M14 10H16M14 12H16" stroke="#623412"/>
  </g>,
  leaf: <g strokeWidth="1.2">
    <path d="M3 17Q2 7 22 3Q22 20 6 20Z" fill="#82b32e" stroke="#316014"/>
    <path d="M6 17Q12 16 22 3Q21 18 6 20Z" fill="#487a1d" stroke="none"/>
    <path d="M3 21Q7 15 19 7M9 15 10 9M12 13 17 12" stroke="#fff092"/>
    <path d="M1 23Q5 16 15 11" stroke="#426318"/>
  </g>,
}

export function Icon({ name, size = 24 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {marks[name]}
    </svg>
  )
}

export function ModeIcon({ endless }) {
  const id = endless ? 'infinity' : 'hourglass'
  return (
    <svg aria-hidden="true" className="mode-icon" viewBox="0 0 64 64" fill="none" strokeLinejoin="round">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.18" y2="1">
          <stop stopColor="#fffbed"/><stop offset=".18" stopColor="#ffd359"/>
          <stop offset=".49" stopColor="#efa717"/><stop offset=".65" stopColor="#fff07f"/>
          <stop offset="1" stopColor="#c1700d"/>
        </linearGradient>
      </defs>
      <g>
        {endless ? (
          <>
            <defs><path id="infinityLoop" d="M32 32C25 24 22 20 16 20a12 12 0 0 0 0 24c12 0 20-24 32-24a12 12 0 0 1 0 24Q42 44 32 32Z"/></defs>
            <use href="#infinityLoop" stroke="#8c3600" strokeWidth="8"/>
            <use href="#infinityLoop" stroke="#fff9ad" strokeWidth="6.6"/>
            <use href="#infinityLoop" stroke="url(#infinity)" strokeWidth="4.8"/>
            <path d="M4 31Q7 14 23 22M37 26Q51 12 59 27" stroke="#fffac1" strokeWidth="1.2"/>
          </>
        ) : (
          <>
            <path d="M17 12C17 26 30 27 30 32S17 39 17 52H47C47 39 34 37 34 32S47 26 47 12Z"
              fill="#fffde2" fillOpacity=".23" stroke="#fff8d7" strokeWidth="1.9"/>
            <path d="M21 19Q22 23 32 30Q41 24 43 19Q32 16 21 19M20 50Q32 36 44 50Z" fill="url(#hourglass)" stroke="#ffe793"/>
            <path d="M32 29v11" stroke="#ffdc63" strokeWidth="1.6" strokeDasharray="4 2 1 2"/>
            <g fill="url(#hourglass)" stroke="#9c521b">
              <rect x="12" y="6" width="40" height="8" rx="4"/>
              <ellipse cx="32" cy="7" rx="20" ry="4" stroke="#fff3bf" strokeWidth="1.6"/>
              <ellipse cx="32" cy="7" rx="16" ry="2" fill="#874209"/>
              <rect x="12" y="51" width="40" height="8" rx="4"/>
              <ellipse cx="32" cy="51" rx="20" ry="4" stroke="#fff3bf" strokeWidth="1.6"/>
            </g>
            <path d="M21 15Q21 20 25 23M21 47Q21 42 26 39" stroke="#fffbe3" strokeWidth="1.6" strokeLinecap="round"/>
          </>
        )}
      </g>
    </svg>
  )
}
