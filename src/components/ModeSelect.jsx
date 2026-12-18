import { useLayoutEffect, useRef, useState } from 'react'
import { unlockAudio } from '../audio/context.js'
import { STAMPS } from '../game/stamps.js'
import { MODS } from '../game/scenarios.js'
import { readSeenMods } from '../game/seenScenarios.js'
import { ROUND_TIME } from '../game/constants.js'
import { Icon, LineIcon } from './Icon.jsx'
import TagMenu, { Dialog, MenuButton } from './TagMenu.jsx'
import { useFullscreenMenu } from './useFullscreenMenu.js'
import { Panel } from './Silk.jsx'
import Guide from './Guide.jsx'
import StampWall from './StampWall.jsx'
import ModCodex from './ModCodex.jsx'
import Landscape from './Landscape.jsx'
import ToyPortrait from './ToyPortrait.jsx'
import { STORY_ARCS, STORY_HIGHLIGHTS } from '../game/environment/highlights.js'
import title from '../assets/title.webp'
import './paperHome.css'
import './collection.css'

function ClassicStart({ play }) {
  return (
    <button type="button" className="home-start" title={`经典模式，${ROUND_TIME} 秒`} onClick={() => play('classic')}>
      <LineIcon name="classic"/>开始
    </button>
  )
}

function HomeMenu({ setPanel, play, soundOn, onToggleSound }) {
  const close = () => setPanel(null)
  const { item, notice } = useFullscreenMenu(close)
  const items = [
    { icon: 'endless', label: '无尽模式', onClick: () => play('endless') },
    { icon: 'leisure', label: '闲甩模式', onClick: () => play('leisure') },
    { icon: 'practice', label: '练习模式', onClick: () => play('practice') },
    { icon: 'book', label: '我的图鉴', 'aria-haspopup': 'dialog', onClick: () => setPanel('stamps') },
    { icon: 'help', label: '玩法说明', 'aria-haspopup': 'dialog', onClick: () => setPanel('help') },
    item,
    { icon: <Icon name={soundOn ? 'sound' : 'muted'}/>, label: '声音', 'aria-pressed': soundOn, onClick: onToggleSound },
  ]
  return (
    <TagMenu className="home-menu" label="游戏菜单" close={close} items={items} notice={notice}>
      {/* showModal 会让弹窗外的按钮失去交互。 */}
      <ClassicStart play={play}/>
    </TagMenu>
  )
}

function HomeDetails({ panel, setPanel, play, stamps, seen, practiced }) {
  const help = panel === 'help'
  const close = () => setPanel(null)
  const label = help ? '玩法说明' : '我的图鉴'
  return (
    <Dialog className="silkHome" label={label} close={close}>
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
    </Dialog>
  )
}

export default function ModeSelect({ stamps, onSelect, practiced, soundOn, onToggleSound, portrait }) {
  const [panel, setPanel] = useState(null)
  const [scenic, setScenic] = useState(false)
  const [scenicMode, setScenicMode] = useState('preview')
  const [storyArc, setStoryArc] = useState('all')
  const [chapter, setChapter] = useState(0)
  const [chapterList, setChapterList] = useState(false)
  const [seen] = useState(readSeenMods)
  const menuButton = useRef(null)
  const wasOpen = useRef(false)
  useLayoutEffect(() => {
    if (!scenic) return
    // WebKit 触屏点击后焦点可能仍在 body，按键不会经过首页按钮。
    const exit = e => {
      if (e.key === 'Escape') {
        if (chapterList) setChapterList(false)
        else setScenic(false)
      }
    }
    document.addEventListener('keydown', exit)
    return () => document.removeEventListener('keydown', exit)
  }, [scenic, chapterList])
  useLayoutEffect(() => {
    // 从挂签切换到图鉴或说明时，原来的触发按钮已被卸载。
    if (!panel && wasOpen.current) menuButton.current.focus({ preventScroll: true })
    wasOpen.current = !!panel
  }, [panel])
  const play = mode => {
    if (mode === 'leisure' || mode === 'practice') unlockAudio()
    onSelect(mode)
  }
  const arcIndices = storyArc === 'all'
    ? STORY_HIGHLIGHTS.map((_, i) => i)
    : STORY_HIGHLIGHTS.reduce((list, item, i) => (item.arc === storyArc ? [...list, i] : list), [])
  const posInArc = Math.max(0, arcIndices.indexOf(chapter))
  const activeIndex = arcIndices[posInArc] ?? 0
  const activeHighlight = scenic && scenicMode === 'story' ? activeIndex : null
  const currentStory = STORY_HIGHLIGHTS[activeIndex]
  const stepChapter = delta => setChapter(arcIndices[(posInArc + delta + arcIndices.length) % arcIndices.length])
  const selectArc = arcId => {
    setStoryArc(arcId)
    const first = arcId === 'all' ? 0 : STORY_HIGHLIGHTS.findIndex(item => item.arc === arcId)
    if (first >= 0) setChapter(first)
  }
  return (
    <main className="home" data-scenic={scenic}>
      <Landscape
        quiet={!scenic}
        preview={!scenic || scenicMode === 'preview'}
        highlightIndex={activeHighlight}
        onHighlightEnd={() => stepChapter(1)}
        portrait={portrait}
      />
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="silk" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 .995  0 0 0 0 .925  -.6 -1.65 -.30 2.05 0"/>
          </filter>
        </defs>
      </svg>
      <button type="button" className="panorama" aria-label={scenic ? '返回首页菜单' : '只看风景'}
        onClick={() => { setChapterList(false); setScenic(!scenic) }} />
      <div className="scenic-pace" role="group" aria-label="观景方式" inert={scenic ? undefined : ''}>
        <button type="button" aria-pressed={scenicMode === 'preview'} title="四季快览：五分钟一年"
          onClick={() => { setScenicMode('preview'); setChapterList(false) }}>快览</button>
        <button type="button" aria-pressed={scenicMode === 'daily'} title="逐日观景：二十四秒一天"
          onClick={() => { setScenicMode('daily'); setChapterList(false) }}>逐日</button>
        <button type="button" aria-pressed={scenicMode === 'story'} title="往事连播：串播跨年重头剧情"
          onClick={() => setScenicMode('story')}>往事</button>
      </div>
      {scenic && scenicMode === 'story' && (
        <aside className="story-bar" aria-label="水乡往事章节">
          {chapterList && (
            <ol className="story-list">
              {arcIndices.map(i => {
                const item = STORY_HIGHLIGHTS[i]
                return (
                  <li key={item.id}>
                    <button type="button" aria-current={i === activeIndex ? 'true' : undefined}
                      onClick={() => { setChapter(i); setChapterList(false) }}>
                      <span>{item.title}</span>
                      <small>{item.year}</small>
                    </button>
                  </li>
                )
              })}
            </ol>
          )}
          <div className="story-arcs" role="group" aria-label="选择故事线">
            {STORY_ARCS.map(arc => (
              <button key={arc.id} type="button" aria-pressed={storyArc === arc.id}
                onClick={() => selectArc(arc.id)}>{arc.label}</button>
            ))}
          </div>
          <div className="story-controls">
            <button type="button" className="story-nav" aria-label="上一幕" onClick={() => stepChapter(-1)}>‹</button>
            <button type="button" className="story-caption" aria-expanded={chapterList}
              onClick={() => setChapterList(open => !open)}>
              <strong>{currentStory.title}<em>{posInArc + 1}/{arcIndices.length} · {currentStory.year}</em></strong>
              <span>{currentStory.note}</span>
            </button>
            <button type="button" className="story-nav" aria-label="下一幕" onClick={() => stepChapter(1)}>›</button>
          </div>
        </aside>
      )}
      <div className="home-layout" inert={scenic ? '' : undefined}>
        <h1 className="brand"><img draggable="false" src={title} alt="竹知了"/><span className="seal"><Icon name="cicada"/></span></h1>
        <ToyPortrait soundOn={soundOn} portrait={portrait}/>
        {!panel && <ClassicStart play={play}/>}
        <MenuButton buttonRef={menuButton} open={panel === 'menu'} onClick={() => setPanel('menu')}/>
      </div>
      {panel === 'menu' ? (
        <HomeMenu setPanel={setPanel} play={play} soundOn={soundOn} onToggleSound={onToggleSound}/>
      ) : panel && (
        <HomeDetails panel={panel} setPanel={setPanel} play={play} stamps={stamps} seen={seen} practiced={practiced}/>
      )}
    </main>
  )
}
