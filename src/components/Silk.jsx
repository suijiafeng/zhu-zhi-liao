import { useId } from 'react'
import { Icon } from './Icon.jsx'
import './silk.css'

// 两张图集都按三列、两行排列。竹蝉单独复用首页原画。
const sheets = [
  ['fish', 'boat', 'target', 'book', 'scroll', 'bell'],
  ['lamp', 'cup', 'kitten', 'fan', 'house', 'spool'],
]

export function Art({ name }) {
  if (name === 'toy') return <i aria-hidden="true" className="object toy" />
  const extra = sheets[1].includes(name)
  const index = sheets[extra ? 1 : 0].indexOf(name)
  if (index < 0) return null
  const backgroundPosition = `${index % 3 * 50}% ${Math.floor(index / 3) * 100}%`
  return <i aria-hidden="true" className={`object ${name}${extra ? ' extra' : ''}`} style={{ backgroundPosition }} />
}

export function Panel({ title, kind, close, cover, corner, home, describedBy, children }) {
  const titleId = useId()
  const sheet = (
    <div className={`silk ${kind}`}>
      <div className="sign">
        <i className="paperFill" aria-hidden="true" />
        <div className="canvasCopy">
          {close && (
            <button type="button" className="closeSheet" onClick={close} aria-label="关闭">
              <Icon name="close" />
            </button>
          )}
          {corner}
          {cover && <Art name={cover} />}
          <h2 id={titleId}>{title}</h2>
          {children}
        </div>
      </div>
    </div>
  )
  // 首页已有原生 dialog。对局沿用 Game 对焦点、暂停和快捷键的管理。
  if (home) return sheet
  return (
    <div className="curtain" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={describedBy}>
      {sheet}
    </div>
  )
}

export function Button({ main, children, ...props }) {
  return <button type="button" className={main ? 'choice primary' : 'choice'} {...props}>{children}</button>
}

export function Stats({ data }) {
  return (
    <div className="figures">
      {data.map(([label, value, unit]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{value}{unit && <em>{unit}</em>}</strong>
        </div>
      ))}
    </div>
  )
}

export function Rule({ children }) {
  return <div className="lineHead">{children}</div>
}
