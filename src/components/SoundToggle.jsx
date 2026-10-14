import ActionIcon from './ActionIcon.jsx'

export default function SoundToggle({ on, onToggle }) {
  return (
    <button
      type="button"
      className={`sound-toggle ${on ? '' : 'is-off'}`}
      onClick={onToggle}
      title={on ? '关闭声音' : '打开声音'}
      aria-label={on ? '关闭声音' : '打开声音'}
    >
      <ActionIcon action="sound" muted={!on} />
      <span aria-hidden="true">{on ? '声开' : '声关'}</span>
    </button>
  )
}
