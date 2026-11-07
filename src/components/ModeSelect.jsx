import { useEffect, useRef, useState } from 'react'
import { unlockAudio } from '../audio/context.js'
import { hasTouchInput } from '../game/motion.js'
import { STAMPS } from '../game/stamps.js'
import { MODS } from '../game/scenarios.js'
import { readSeenMods } from '../game/seenScenarios.js'
import { COMBO_SHIELD_AT, ROUND_TIME } from '../game/constants.js'
import { Icon, ModeIcon } from './Icon.jsx'
import SoundToggle from './SoundToggle.jsx'
import StampWall from './StampWall.jsx'
import ModCodex from './ModCodex.jsx'
import Landscape from './Landscape.jsx'
import ToyPortrait from './ToyPortrait.jsx'
import title from '../assets/title.webp'
import './paperHome.css'

function Plaque({ endless }) {
  const key = endless ? 'red' : 'jade'
  const rim = 'M53 5H347Q366 5 371 25Q395 27 395 50V78Q395 100 371 103Q366 123 347 123H53Q34 123 29 103Q5 100 5 78V50Q5 27 29 25Q34 5 53 5Z'
  return (
    <svg className="plaque" viewBox="0 0 400 136" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={key+'Gold'} x2="0" y2="1">
          <stop stopColor="#ffedb1"/>
          <stop offset=".55" stopColor="#db9e42"/>
          <stop offset="1" stopColor="#f6cc78"/>
        </linearGradient>
        <linearGradient id={key} x2="0" y2="1">
          <stop stopColor={endless ? '#ac4230' : '#24764b'}/>
          <stop offset=".85" stopColor={endless ? '#7f251b' : '#03432c'}/>
          <stop offset="1" stopColor={endless ? '#923422' : '#0f5739'}/>
        </linearGradient>
        <pattern id={key+'Wood'} width="120" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 3Q36 5 52 3T120 3M8 11Q26 9 39 10M66 14Q86 12 113 15M0 19Q26 17 56 19T120 19" fill="none" stroke="#fff4b8" strokeOpacity=".09"/>
          <path d="M0 5Q28 8 44 6T120 5M30 15Q45 17 60 14M82 10H94" fill="none" stroke="#390b04" strokeOpacity=".15"/>
        </pattern>
        <path id={key+'Leaf'} d="M15 72Q28 76 31 89Q20 82 15 72M23 56Q31 67 29 81Q23 72 23 56M40 61Q40 73 32 83Q32 71 40 61M13 85Q28 85 38 95Q22 94 13 85M45 73Q44 89 39 94Q38 83 45 73M22 70L49 103Q30 89 22 70"/>
      </defs>
      <path d={rim} transform="translate(0 5)" fill="#713910" stroke="#633008" strokeWidth="6"/>
      <path d={rim} fill={'url(#'+key+')'} stroke={'url(#'+key+'Gold)'} strokeWidth="5"/>
      <path d={rim} fill={'url(#'+key+'Wood)'} stroke="#613a18" strokeWidth="1.5"/>
      <g fill={'url(#'+key+'Gold)'}>
        <use href={'#'+key+'Leaf'}/><use href={'#'+key+'Leaf'} transform="translate(400 0) scale(-1 1)"/>
      </g>
    </svg>
  )
}

function ModeButton({ endless = false, play }) {
  return (
    <button type="button" className="mode-button" onClick={() => play(endless ? 'endless' : 'classic')}>
      <span className="mode-face">
        <Plaque endless={endless}/>
        <ModeIcon endless={endless}/>
        <strong>{endless ? '无尽模式' : '经典模式'}</strong>
        <small>{endless ? '不限时' : ROUND_TIME + ' 秒'}</small>
      </span>
    </button>
  )
}

function HomeDialog({ panel, setPanel, play, stamps, seen, practiced }) {
  const ref = useRef(null)
  const help = panel === 'help'
  const close = () => setPanel(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} className="overlay-card home-dialog" aria-labelledby="home-dialog-title"
      onCancel={close} onClick={e => {
        if (e.target !== ref.current) return
        const r = ref.current.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
      }}>
      <div className="dialog-heading">
        <h2 id="home-dialog-title">{help ? '怎么玩' : '我的图鉴'}</h2>
        <button type="button" className="round-btn" aria-label="关闭" onClick={close}><Icon name="close"/></button>
      </div>
      {help ? (
        <>
          <ol className="help-list">
            <li><strong>画圈</strong>按住画面绕竹棒转，进了红区就放慢</li>
            <li><strong>得分</strong>绿区半秒一拍，连击 {COMBO_SHIELD_AT} 次得护盾</li>
            <li><strong>掐线和放飞</strong>按住右下角手势掐线消音，左下角光圈蓄满后点蝉翼放飞{hasTouchInput() ? '或摇一摇手机' : '。空格掐线，F 放飞'}</li>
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
    </dialog>
  )
}

export default function ModeSelect({ stamps, onSelect, practiced, soundOn, onToggleSound }) {
  const [panel, setPanel] = useState(null)
  const [seen] = useState(readSeenMods)
  const play = mode => {
    if (mode === 'leisure' || mode === 'practice') unlockAudio()
    onSelect(mode)
  }
  return (
    <main className="home">
      <Landscape/>
      <div className="home-tools">
        <SoundToggle on={soundOn} onToggle={onToggleSound}/>
        <button className="round-btn" type="button" title="玩法与练习" aria-label="玩法与练习" onClick={() => setPanel('help')}><Icon name="help"/></button>
      </div>
      <div className="home-layout">
        <header className="brand">
          <h1><img draggable="false" src={title} alt="竹知了"/><span className="seal"><Icon name="cicada"/></span></h1>
        </header>
        <ToyPortrait soundOn={soundOn}/>
        <section className="challenge" aria-label="挑战模式">
          <ModeButton play={play}/>
          <ModeButton endless play={play}/>
        </section>
        <nav className="home-nav" aria-label="更多玩法与收集">
          <button type="button" onClick={() => play('leisure')}><Icon name="leaf"/>闲甩</button>
          <button type="button" onClick={() => setPanel('stamps')} aria-label="图鉴，印章和彩头"><Icon name="book"/>图鉴</button>
        </nav>
      </div>
      {panel && <HomeDialog panel={panel} setPanel={setPanel} play={play} stamps={stamps} seen={seen} practiced={practiced}/>}
    </main>
  )
}
