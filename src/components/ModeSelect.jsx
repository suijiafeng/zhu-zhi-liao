import { useEffect, useRef, useState } from 'react'
import { unlockAudio } from '../audio/context.js'
import { STAMPS } from '../game/stamps.js'
import StampWall from './StampWall.jsx'
import ModCodex from './ModCodex.jsx'
import ToyPortrait from './ToyPortrait.jsx'
import './paperHome.css'

const modes = [
  ['leisure', '闲甩', '不计分，也不赶时间。'],
  ['classic', '经典', '六十秒里，看看能甩几拍。'],
  ['endless', '无尽', '不设时限，越往后越难。'],
]

function BookIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <path d="M3 4.8c3.8-.9 6.1-.4 9 1.5 2.9-1.9 5.2-2.4 9-1.5v13c-3.8-.9-6.1-.4-9 1.5-2.9-1.9-5.2-2.4-9-1.5zM12 6.4v12"/>
  </svg>
}
function Scrapbook({ stamps, close }) {
  const dialog = useRef(null)
  const [chapter, setChapter] = useState('stamps')
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => { if (el.open) el.close() }
  }, [])
  return <dialog ref={dialog} className="paper-book" aria-labelledby="book-title" onCancel={close}
    onClick={e => { if (e.target === dialog.current) {
      const r=dialog.current.getBoundingClientRect()
      if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) close()
    } }}>
    <header><h2 id="book-title">我的图鉴</h2><button type="button" onClick={close} autoFocus aria-label="合上图鉴">合上</button></header>
    <div className="book-tabs" aria-label="图鉴章节">
      <button type="button" aria-pressed={chapter==='stamps'} onClick={()=>setChapter('stamps')}>印章 <small>{stamps.length}/{STAMPS.length}</small></button>
      <button type="button" aria-pressed={chapter==='mods'} onClick={()=>setChapter('mods')}>彩头</button>
    </div>
    {chapter==='stamps' ? <StampWall earned={stamps}/> : <ModCodex/>}
  </dialog>
}
export default function ModeSelect({ bestClassic, bestEndless, stamps, onSelect, practiced }) {
  const [mode,setMode]=useState('leisure')
  const [book,setBook]=useState(false)
  const opener=useRef(null)
  const best=mode==='classic'?bestClassic:mode==='endless'?bestEndless:0
  const play = choice => {
    if (choice === 'leisure' || choice === 'practice') unlockAudio()
    onSelect(choice)
  }
  const closeBook=()=>{setBook(false); requestAnimationFrame(()=>opener.current?.focus())}
  return <main className="paper-home">
    <div className="paper-sheet">
      <div className="paper-meta"><button type="button" data-book ref={opener} onClick={()=>setBook(true)}><BookIcon/>图鉴</button></div>
      <div className="paper-scene">
        <header className="paper-intro"><h1>竹知了</h1><p>绕着竹棒画个圈，听它叫。</p></header>
        <figure className="paper-toy"><ToyPortrait/></figure>
        <section className="paper-controls" aria-label="开始游戏">
          <fieldset className="paper-modes"><legend>选择玩法</legend>
            {modes.map(([value,label])=><label key={value}>
              <input type="radio" name="play-mode" value={value} checked={value===mode} onChange={()=>setMode(value)}/>
              <span>{label}</span>
            </label>)}
          </fieldset>
          <p className="paper-caption" aria-live="polite">{modes.find(([id])=>id===mode)[2]}{best>0 && <small>最高 {best} 分</small>}</p>
          <div className="paper-actions">
            <button type="button" className="paper-start" onClick={()=>play(mode)}>甩起来 <span aria-hidden="true">→</span></button>
            <button type="button" data-learn onClick={()=>play('practice')}>{practiced?'再练一甩':'学着甩'}</button>
          </div>
        </section>
      </div>
    </div>
    {book && <Scrapbook stamps={stamps} close={closeBook}/>}
  </main>
}
