import { Art } from './Silk.jsx'

export default function SoundToggle({ on, onToggle }) {
  return (
    <button type="button" className="chime" onClick={onToggle} aria-label="声音"
      aria-pressed={on} title={on ? '关闭声音' : '打开声音'}>
      <Art name="bell" />
      <small>{on ? '开' : '关'}</small>
    </button>
  )
}
