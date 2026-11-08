import { useEffect, useRef, useState } from 'react'
import { unlockAudio } from '../audio/context.js'
import { hasTouchInput } from '../game/motion.js'
import { STAMPS } from '../game/stamps.js'
import { MODS } from '../game/scenarios.js'
import { readSeenMods } from '../game/seenScenarios.js'
import { COMBO_SHIELD_AT, ROUND_TIME } from '../game/constants.js'
import { Icon, LineIcon } from './Icon.jsx'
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
      <button type="button" onClick={() => play('endless')}><LineIcon name="endless"/>无尽模式</button>
      <button type="button" onClick={() => play('leisure')}><LineIcon name="leisure"/>闲甩模式</button>
      <button type="button" onClick={() => play('practice')}><LineIcon name="practice"/>练习模式</button>
      <hr/>
      <button type="button" onClick={() => setPanel('stamps')}><LineIcon name="book"/>我的图鉴</button>
      <button type="button" onClick={() => setPanel('help')}><LineIcon name="help"/>玩法说明</button>
      <button type="button" aria-pressed={soundOn} onClick={onToggleSound}>
        <Icon name={soundOn ? 'sound' : 'muted'}/>声音
        <span aria-hidden="true">{soundOn ? '开' : '关'}</span>
      </button>
    </HomeDialog>
  )
}

function HomeDetails({ panel, setPanel, play, stamps, seen, practiced }) {
  const help = panel === 'help'
  const close = () => setPanel(null)
  const label = help ? '怎么玩' : '我的图鉴'
  return (
    <HomeDialog className="overlay-card home-dialog" label={label} close={close}>
      <div className="dialog-heading">
        <h2>{label}</h2>
        <button type="button" className="round-btn" aria-label="关闭" onClick={close}><Icon name="close"/></button>
      </div>
      {help ? (
        <>
          <ol className="help-list">
            <li><strong>画圈</strong>按住画面绕竹棒转，进了红区就放慢</li>
            <li><strong>得分</strong>绿区半秒一拍，连击 {COMBO_SHIELD_AT} 次得护盾</li>
            <li><strong>掐线和放飞</strong>按住「掐线」消音，蓄满后点「放飞」{hasTouchInput() ? '或摇一摇手机' : '。空格掐线，F 放飞'}</li>
            <li><strong>闲甩</strong>甩出蝉鸣，停下听树梢的回应</li>
          </ol>
          <button className="btn btn-primary" type="button" onClick={() => play('practice')}>{practiced ? '再练一次' : '开始练习'}</button>
        </>
      ) : (
        <>
          <div className="book-tabs">
            <button type="button" aria-pressed={panel === 'stamps'} onClick={() => setPanel('stamps')}>印章 {stamps.length}/{STAMPS.length}</button>
            <button type="button" aria-pressed={panel === 'mods'} onClick={() => setPanel('mods')}>彩头 {seen.size}/{MODS.length}</button>
          </div>
          <div className="book-content" key={panel}>
            {panel === 'stamps' ? <StampWall earned={stamps}/> : <ModCodex seen={seen}/>}
          </div>
        </>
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
