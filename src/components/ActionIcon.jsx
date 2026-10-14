// Original, hand-drawn action cues; labels and hotkeys stay accessible.
// The SVGs are visual only, so there is no extra interactive target.
export default function ActionIcon({ action, muted = false }) {
  if (action === 'retry' || action === 'home') {
    return (
      <svg className="result-action-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {action === 'retry' ? (
          <><path d="M4 10a8 8 0 1 1 1.2 6.5" /><path d="M4 4v6h6" /></>
        ) : (
          <><path d="m3 11 9-8 9 8M6 10v10h12V10" /><path d="M10 20v-6h4v6" /></>
        )}
      </svg>
    )
  }
  if (action === 'pinch') {
    return (
      <svg className="action-icon" aria-hidden="true" focusable="false" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {/* A thread passing between two fingertips, not scissors/cutting. */}
        <path d="M16 2v28" opacity=".65" />
        <path d="M3 24c2.5-4.2 3.1-7.9 5.1-9.9 1.7-1.7 4.2-1 4.7.8l.7 2.7c.3 1.1-.6 2.1-1.7 1.9l-2.2-.6" />
        <path d="M29 8c-2.5 4.2-3.1 7.9-5.1 9.9-1.7 1.7-4.2 1-4.7-.8l-.7-2.7c-.3-1.1.6-2.1 1.7-1.9l2.2.6" />
        <path d="m12.4 8.6 3.6 3.6 3.6-3.6M12.4 23.4l3.6-3.6 3.6 3.6" strokeWidth="1.35" opacity=".7" />
      </svg>
    )
  }
  if (action === 'fly') {
    return (
      <svg className="action-icon" aria-hidden="true" focusable="false" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {/* The bamboo toy rises while its two fins open outwards. */}
        <path d="M16 2v7m-4-3 4-4 4 4" />
        <rect x="13.2" y="12" width="5.6" height="12" rx="2.2" />
        <path d="M13.2 15.4C9.7 9.2 2.3 10 4.1 14.6c1.4 3.7 5.5 6.2 9.1 5.1m5.6-4.3c3.5-6.2 10.9-5.4 9.1-.8-1.4 3.7-5.5 6.2-9.1 5.1M16 24v5" />
      </svg>
    )
  }
  return (
    <svg className="sound-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9h4l5-4v14l-5-4H3z" />
      {muted ? <path d="m16 9 5 6m0-6-5 6" /> : <path d="M16 8c2.5 2.3 2.5 5.7 0 8m3-11c4.2 4 4.2 10 0 14" />}
    </svg>
  )
}
