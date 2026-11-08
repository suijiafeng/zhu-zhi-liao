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

function Lake({ art }) {
  return (
    <div className="sketch" aria-hidden="true">
      <svg className="mountains" viewBox="0 0 360 92" preserveAspectRatio="none" fill="currentColor">
        <path opacity=".075" d="M0 16Q22 15 37 29T73 36Q98 33 130 53T193 62Q232 57 250 34T292 24Q324 11 360 1V92H0"/>
        <path opacity=".09" d="M0 24Q20 49 42 43T91 53Q129 76 175 69Q218 62 244 53T294 37Q332 49 360 25V92H0"/>
        <path opacity=".15" d="M0 44Q21 48 44 62T108 75L35 79 0 78M360 36Q321 42 310 56T245 78L360 79"/>
        <path opacity=".14" d="M0 78Q77 74 140 78T360 77V92H0"/>
        <path opacity=".28" d="M0 78Q32 61 66 76T108 80H0M360 64Q329 68 302 77T242 80H360"/>
        <path stroke="currentColor" strokeWidth=".9" strokeLinecap="round" opacity=".42"
          d="M43 83h29m6 0h3m15-3h35m4 0h2m-33 6h36m8 0h3m78-3h47m9 0h4m-40 4h10m-67-6h26m-42 6h21"/>
      </svg>
      <div className="skylight" />
      <svg className="flock" viewBox="0 0 68 44" fill="currentColor">
        <path d="M1 17Q9 14 15 20Q19 13 27 14Q18 16 15 24Q10 17 1 17M34 11Q39 10 42 13Q44 8 51 7Q45 10 43 16Q39 12 34 11M33 32Q38 31 44 34Q46 29 53 29Q48 31 44 37Q40 33 33 32"/>
      </svg>
      <Art name={art} />
    </div>
  )
}

function Pendant() {
  return (
    <>
      <div className="cord" aria-hidden="true">
        <i className="bead" /><i className="bead" /><i className="bead" />
      </div>
      <div className="paperFill" aria-hidden="true">
        <svg viewBox="0 0 360 48" preserveAspectRatio="none" fill="currentColor">
          <path d="M0 24Q55 5 145 26T360 14V48H0" opacity=".045"/>
          <path d="M0 9Q72 45 206 26T360 35V48H0" opacity=".055"/>
          <path d="M0 18Q120 55 240 23T390 48" stroke="currentColor" opacity=".14" fill="none"/>
        </svg>
      </div>
    </>
  )
}

// 带简介的挂签横屏时左右分栏。长内容在操作区上方独立滚动。
export function Panel({ title, kind, close, cover, corner, home, describedBy, intro, actions, children }) {
  const titleId = useId()
  const heading = (
    <>
      {cover && <Lake art={cover} />}
      <h2 id={titleId}>{title}</h2>
      {intro}
    </>
  )
  const sheet = (
    <div className={`silk ${kind}${intro ? ' split' : ''}`}>
      <div className="sign">
        <Pendant />
        <div className="canvasCopy">
          {close && (
            <button type="button" className="closeSheet" onClick={close} aria-label="关闭">
              <Icon name="close" />
            </button>
          )}
          {corner}
          {intro ? (
            <>
              <div className="intro">{heading}</div>
              <div className="actionCol">
                {actions ? <div className="story">{children}</div> : children}
                {actions && <div className="buttons">{actions}</div>}
              </div>
            </>
          ) : <>{heading}{children}</>}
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
