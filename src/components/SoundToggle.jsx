import { Icon } from './Icon.jsx'

export default function SoundToggle({ on, onToggle }) {
  return (
    <button type="button" className="round-btn" onClick={onToggle}
      aria-label={on ? '关闭声音' : '打开声音'} title={on ? '关闭声音' : '打开声音'}>
      <Icon name={on ? 'sound' : 'muted'} />
    </button>
  )
}
