const marks = {
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  cicada: <g strokeWidth="1.2">
    <path d="M8 5Q12 2 16 5L15 9 12 11 9 9ZM9 7H15M9 6 5 3M15 6 19 3M9 9Q0 13 6 22L11 11M15 9Q24 13 18 22L13 11M9 16 12 21 15 16M9 13Q5 13 5 18M15 13Q19 13 19 18"/>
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
      {name === 'classic' && <path fill="currentColor" strokeWidth="1.5" d="M10 6.2Q10 4.4 11.8 5.4L27 15Q28.5 16 27 17L11.8 26.6Q10 27.6 10 25.8Z"/>}
    </svg>
  )
}
