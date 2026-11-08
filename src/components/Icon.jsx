const marks = {
  sound: <><path d="M3 9v6h4l5 4V5L7 9Z" fill="currentColor"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></>,
  muted: <><path d="M3 9v6h4l5 4V5L7 9Z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/></>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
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
}

export function Icon({ name, size = 24 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {marks[name]}
    </svg>
  )
}

export function LineIcon({ name }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" fill="none"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {name === 'menu' && <path strokeWidth="2.2" d="M4 8h24M4 16h24M4 24h24"/>}
      {name === 'practice' && <><circle cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="6.5"/><circle cx="16" cy="16" r="1.3" fill="currentColor"/></>}
      {name === 'book' && <path d="M3 6.5Q9 4 16 8Q23 4 29 6.5V26Q22.5 23.5 16 27Q9.5 23.5 3 26ZM16 8V27" />}
      {name === 'help' && <><circle cx="16" cy="16" r="12.25"/><path strokeWidth="2" d="M11.9 12.1C12.5 6.2 22.2 7.3 20.4 13.3C19.6 15.7 16 15.7 16 19.1M16 23h.05"/></>}
      {name === 'classic' && <path fill="currentColor" strokeWidth="1.5" d="M10 6.2Q10 4.4 11.8 5.4L27 15Q28.5 16 27 17L11.8 26.6Q10 27.6 10 25.8Z"/>}
      {name === 'endless' && <path strokeWidth="2" d="M16 16C12 10.6 10.3 9.4 7.7 9.4C.6 9.4.6 22.6 7.7 22.6C14.3 22.6 17.7 9.4 24.3 9.4C31.4 9.4 31.4 22.6 24.3 22.6C21.7 22.6 20 21.4 16 16Z"/>}
      {name === 'leisure' && <><path d="M7 24.5C.8 13.6 10 8.4 17.1 8C22.4 7.6 24.8 6.2 27.4 3.7C28 23 20.1 29.8 10 26.1"/><path d="M3.8 28.4C8 21.7 13 21.9 20.4 13.2M10 21.9L10.3 16.8M15.2 18.7L20.1 18.5"/></>}
    </svg>
  )
}
