import { useEffect, useRef, useState } from 'react'
import { unlockAudio } from '../audio/context.js'
import { STAMPS } from '../game/stamps.js'
import { MODS } from '../game/scenarios.js'
import { readSeenMods } from '../game/seenScenarios.js'
import { ROUND_TIME } from '../game/constants.js'
import { Icon, LineIcon } from './Icon.jsx'
import { Art, Panel } from './Silk.jsx'
import Guide from './Guide.jsx'
import StampWall from './StampWall.jsx'
import ModCodex from './ModCodex.jsx'
import Landscape from './Landscape.jsx'
import ToyPortrait from './ToyPortrait.jsx'
import title from '../assets/title.webp'
import './paperHome.css'

function HomeDialog({ className, label, close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} className={className} aria-label={label}
      onCancel={close} onClick={e => {
        if (e.target !== ref.current) return
        const r = ref.current.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
      }}>
      {children}
    </dialog>
  )
}

function HomeMenu({ setPanel, play, soundOn, onToggleSound }) {
  return (
    <HomeDialog className="home-menu" label="游戏菜单" close={() => setPanel(null)}>
      <button className="menu-close" aria-label="关闭菜单" onClick={() => setPanel(null)}><Icon name="close"/></button>
      <div className="menu-rack">
        <div className="mode-tags">
          <button type="button" onClick={() => play('endless')}><Art name="fish"/><span>无尽模式</span></button>
          <button type="button" onClick={() => play('leisure')}><Art name="boat"/><span>闲甩模式</span></button>
          <button type="button" onClick={() => play('practice')}><Art name="target"/><span>练习模式</span></button>
        </div>
        <div className="menu-tools">
          <button type="button" onClick={() => setPanel('stamps')}><Art name="book"/>我的图鉴</button>
          <button type="button" onClick={() => setPanel('help')}><Art name="scroll"/>玩法说明</button>
          <button type="button" aria-pressed={soundOn} onClick={onToggleSound}>
            <Art name="bell"/>
            <span>声音<b aria-hidden="true">{soundOn ? '开' : '关'}</b></span>
          </button>
        </div>
      </div>
    </HomeDialog>
  )
}

function HomeDetails({ panel, setPanel, play, stamps, seen, practiced }) {
  const help = panel === 'help'
  const close = () => setPanel(null)
  const label = help ? '玩法说明' : '我的图鉴'
  return (
    <HomeDialog className="silkHome" label={label} close={close}>
      {help ? (
        <Guide close={close} onPractice={() => play('practice')} practiced={practiced}/>
      ) : (
        <Panel home close={close} title={label} kind="booklet">
          <div className="switches">
            <button type="button" aria-pressed={panel === 'stamps'} onClick={() => setPanel('stamps')}>印章 <small>{stamps.length}/{STAMPS.length}</small></button>
            <button type="button" aria-pressed={panel === 'mods'} onClick={() => setPanel('mods')}>彩头 <small>{seen.size}/{MODS.length}</small></button>
          </div>
          {panel === 'stamps' ? <StampWall earned={stamps}/> : <ModCodex seen={seen}/>}
        </Panel>
      )}
    </HomeDialog>
  )
}

export default function ModeSelect({ stamps, onSelect, practiced, soundOn, onToggleSound }) {
  const [panel, setPanel] = useState(null)
  const [scenic, setScenic] = useState(false)
  const [seen] = useState(readSeenMods)
  const play = mode => {
    if (mode === 'leisure' || mode === 'practice') unlockAudio()
    onSelect(mode)
  }
  return (
    <main className="home" data-scenic={scenic} onKeyDown={e => { if (e.key === 'Escape') setScenic(false) }}>
      <Landscape quiet/>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="silk" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 .995  0 0 0 0 .925  -.6 -1.65 -.30 2.05 0"/>
          </filter>
        </defs>
      </svg>
      <button type="button" className="panorama" aria-label={scenic ? '返回首页菜单' : '只看风景'}
        onClick={() => setScenic(!scenic)} />
      <div className="home-layout">
        <h1 className="brand"><img draggable="false" src={title} alt="竹知了"/><span className="seal"><Icon name="cicada"/></span></h1>
        <ToyPortrait soundOn={soundOn}/>
        <button type="button" className="home-start" title={`经典模式，${ROUND_TIME} 秒`} onClick={() => play('classic')}>
          <LineIcon name="classic"/>开始
        </button>
        <button type="button" className="menu-toggle" aria-label="菜单" aria-haspopup="dialog"
          aria-expanded={panel === 'menu'} onClick={() => setPanel('menu')}>
          <LineIcon name="menu"/>
        </button>
      </div>
      {panel === 'menu' ? (
        <HomeMenu setPanel={setPanel} play={play} soundOn={soundOn} onToggleSound={onToggleSound}/>
      ) : panel && (
        <HomeDetails panel={panel} setPanel={setPanel} play={play} stamps={stamps} seen={seen} practiced={practiced}/>
      )}
    </main>
  )
}
