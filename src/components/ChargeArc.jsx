export default function ChargeArc({ percent }) {
  const curve = 'M1 2 Q26 11 51 2'
  return (
    <svg className="action-charge" viewBox="0 0 52 9" fill="none" strokeLinecap="round" aria-hidden="true">
      <path d={curve} stroke="#e8fffe99" strokeWidth="1.4" />
      {percent > 0 && (
        <path d={curve} stroke="#ffe299" strokeWidth="2.4" pathLength="100" strokeDasharray={`${percent} 100`} />
      )}
    </svg>
  )
}
