export default function ActionIcon({ action }) {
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
