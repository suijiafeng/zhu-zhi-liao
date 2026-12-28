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
import { currentWorldMoment } from '../game/environment/worldClock.js'
import { previewYear } from '../game/environment/seasons.js'
import {
  centuryBounds, centuryOf, chronicleCast, chronicleMilestones, formatTimelineStamp,
  TIMELINE_SPEEDS,
} from '../game/environment/chronicle.js'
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
  const [chronicleSeed, setChronicleSeed] = useState(0)
  const [chronicleAnchor, setChronicleAnchor] = useState(2)
  const [chronicleSeekId, setChronicleSeekId] = useState(0)
  const [chronicleSpeed, setChronicleSpeed] = useState(1)
  const [chroniclePaused, setChroniclePaused] = useState(false)
  const [chronicleHidden, setChronicleHidden] = useState(false)
  const [panelOffset, setPanelOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [focusRole, setFocusRole] = useState('cats')
  const [milestoneOpen, setMilestoneOpen] = useState(false)
  const [liveSnap, setLiveSnap] = useState(null)
  const [seen] = useState(readSeenMods)
  const menuButton = useRef(null)
  const wasOpen = useRef(false)
  const dragRef = useRef(null)
  const homeRef = useRef(null)
  const panelRef = useRef(null)
  const exitScenic = () => {
    setMilestoneOpen(false)
    setChronicleHidden(false)
    setScenicMode('preview')
    setScenic(false)
  }
  useLayoutEffect(() => {
    if (!scenic) return
    // WebKit 触屏点击后焦点可能仍在 body，按键不会经过首页按钮。
    const exit = e => {
      if (e.key === 'Escape') {
        if (milestoneOpen) setMilestoneOpen(false)
        else exitScenic()
      }
    }
    document.addEventListener('keydown', exit)
    return () => document.removeEventListener('keydown', exit)
  }, [scenic, milestoneOpen])
  useLayoutEffect(() => {
    // 从挂签切换到图鉴或说明时，原来的触发按钮已被卸载。
    if (!panel && wasOpen.current) menuButton.current.focus({ preventScroll: true })
    wasOpen.current = !!panel
  }, [panel])
  const play = mode => {
    if (mode === 'leisure' || mode === 'practice') unlockAudio()
    onSelect(mode)
  }
  const seekChronicle = seconds => {
    setChronicleAnchor(seconds)
    setChronicleSeekId(id => id + 1)
  }
  const openChronicle = () => {
    const { seed, seconds } = currentWorldMoment()
    setChronicleSeed(seed)
    seekChronicle(seconds)
    setChronicleHidden(false)
    setScenicMode('chronicle')
  }
  const inChronicle = scenic && scenicMode === 'chronicle'
  const currentSec = liveSnap?.seconds ?? chronicleAnchor
  const century = centuryOf(currentSec)
  const { min: sliderMin, max: sliderMax, startYear, endYear } = centuryBounds(century)
  const milestones = inChronicle ? chronicleMilestones(chronicleSeed, century) : []
  const timeline = inChronicle ? {
    seed: chronicleSeed,
    anchor: chronicleAnchor,
    seekId: chronicleSeekId,
    speed: chronicleSpeed,
    paused: chroniclePaused,
    onSample: scene => setLiveSnap({
      seconds: scene.timelineSeconds ?? 0,
      stamp: formatTimelineStamp(scene),
      cast: chronicleCast(scene),
    }),
  } : null
  const cast = liveSnap?.cast ?? []
  const focused = cast.find(c => c.id === focusRole) ?? cast[0]
  const cycleSpeed = () => {
    const next = TIMELINE_SPEEDS[(TIMELINE_SPEEDS.indexOf(chronicleSpeed) + 1) % TIMELINE_SPEEDS.length]
    setChronicleSpeed(next)
  }
  const startDrag = (e, allowButton = false) => {
    if (e.button > 0) return
    if (!allowButton && e.target.closest('button, input')) return
    const host = homeRef.current?.getBoundingClientRect()
    const box = panelRef.current?.getBoundingClientRect()
    dragRef.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: panelOffset.x,
      originY: panelOffset.y,
      moved: false,
      minX: host && box ? panelOffset.x + (host.left + 8 - box.left) : -400,
      maxX: host && box ? panelOffset.x + (host.right - 8 - box.right) : 400,
      minY: host && box ? panelOffset.y + (host.top + 8 - box.top) : -600,
      maxY: host && box ? panelOffset.y + (host.bottom - 8 - box.bottom) : 120,
    }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragging(true)
  }
  const moveDrag = e => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY
    if (!d.moved && Math.hypot(dx, dy) > 5) d.moved = true
    if (!d.moved) return
    const x = Math.min(d.maxX, Math.max(d.minX, d.originX + dx))
    const y = Math.min(d.maxY, Math.max(d.minY, d.originY + dy))
    setPanelOffset({ x, y })
  }
  const endDrag = e => {
    const d = dragRef.current
    if (!d || d.id !== e.pointerId) return
    e.currentTarget.releasePointerCapture?.(e.pointerId)
    dragRef.current = null
    setDragging(false)
    return d.moved
  }
  const dragStyle = { '--drag-x': `${panelOffset.x}px`, '--drag-y': `${panelOffset.y}px` }
  return (
    <main ref={homeRef} className="home" data-scenic={scenic}>
      <Landscape
        quiet={!scenic}
        preview={!scenic || scenicMode === 'preview'}
        timeline={timeline}
        portrait={portrait}
      />
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="silk" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 .995  0 0 0 0 .925  -.6 -1.65 -.30 2.05 0"/>
          </filter>
        </defs>
      </svg>
      <button type="button" className="panorama"
        aria-label={scenic ? '返回首页菜单' : '只看风景'}
        onClick={() => (scenic ? exitScenic() : setScenic(true))} />
      <div className="scenic-pace" role="group" aria-label="观景方式" inert={scenic ? undefined : ''}>
        <button type="button" aria-pressed={scenicMode === 'preview'} title="四季快览：五分钟一年"
          onClick={() => { setScenicMode('preview'); setMilestoneOpen(false); setChronicleHidden(false) }}>快览</button>
        <button type="button" aria-pressed={scenicMode === 'daily'} title="逐日观景：二十四秒一天"
          onClick={() => { setScenicMode('daily'); setMilestoneOpen(false); setChronicleHidden(false) }}>逐日</button>
        <button type="button" aria-pressed={scenicMode === 'chronicle'} title="百年纪年：同一座水乡的时间主线与众生视角"
          onClick={openChronicle}>纪年</button>
      </div>
      {inChronicle && chronicleHidden && (
        <button
          ref={panelRef}
          type="button"
          className="chronicle-pill"
          data-dragging={dragging || undefined}
          style={dragStyle}
          aria-label="展开或拖动纪年面板"
          title="轻点展开，按住可拖动位置"
          onPointerDown={e => startDrag(e, true)}
          onPointerMove={moveDrag}
          onPointerUp={e => { if (!endDrag(e)) setChronicleHidden(false) }}
          onPointerCancel={endDrag}
        >
          {liveSnap?.stamp ?? '第 1 年 · 春'}
        </button>
      )}
      {inChronicle && !chronicleHidden && (
        <aside
          ref={panelRef}
          className="story-bar chronicle-bar"
          data-dragging={dragging || undefined}
          style={dragStyle}
          aria-label="水乡百年纪年"
        >
          {milestoneOpen && (
            <ol className="story-list">
              {milestones.map(m => (
                <li key={m.label}>
                  <button type="button"
                    onClick={() => { seekChronicle(m.seconds); setMilestoneOpen(false); setChronicleHidden(true) }}>
                    <span>{m.label}</span>
                  </button>
                </li>
              ))}
            </ol>
          )}
          {cast.length > 0 && (
            <div className="story-arcs" role="group" aria-label="切换此时视角">
              {cast.map(role => (
                <button key={role.id} type="button" aria-pressed={focusRole === role.id}
                  data-present={role.present || undefined}
                  onClick={() => setFocusRole(role.id)}>
                  {role.label}
                </button>
              ))}
            </div>
          )}
          <div className="chronicle-panel"
            onPointerDown={e => startDrag(e, false)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <div className="chronicle-grip" aria-hidden="true" title="按住拖动面板位置" />
            <div className="chronicle-top">
              <button type="button" className="chronicle-btn" aria-label={chroniclePaused ? '继续流逝' : '暂停时间'}
                onClick={() => setChroniclePaused(p => !p)}>{chroniclePaused ? '▶' : '❚❚'}</button>
              <button type="button" className="chronicle-stamp" aria-expanded={milestoneOpen}
                onClick={() => setMilestoneOpen(o => !o)}>
                <strong>{liveSnap?.stamp ?? '第 1 年 · 春'}</strong>
                <small>刻度 ▾</small>
              </button>
              <div className="chronicle-actions">
                <button type="button" className="chronicle-btn chronicle-speed" title="切换时间流速"
                  onClick={cycleSpeed}>{chronicleSpeed}×</button>
                <button type="button" className="chronicle-btn chronicle-hide" title="收起面板以观看完整画面"
                  onClick={() => { setMilestoneOpen(false); setChronicleHidden(true) }}>收起</button>
              </div>
            </div>
            <div className="chronicle-track">
              <button type="button" className="chronicle-era" disabled={currentSec < 10 * previewYear}
                title="上十年" aria-label="上十年"
                onClick={() => seekChronicle(Math.max(0, currentSec - 10 * previewYear))}>‹</button>
              <input
                type="range"
                className="chronicle-slider"
                aria-label={`拖动第 ${startYear} 至 ${endYear} 年时间线`}
                min={sliderMin}
                max={sliderMax}
                step={1}
                value={Math.min(sliderMax, Math.max(sliderMin, Math.round(currentSec)))}
                onChange={e => seekChronicle(Number(e.target.value))}
              />
              <button type="button" className="chronicle-era"
                title="下十年" aria-label="下十年"
                onClick={() => seekChronicle(currentSec + 10 * previewYear)}>›</button>
            </div>
            {focused && (
              <p className="chronicle-line">
                <em>{focused.label} · {focused.tag}</em>
                <span>{focused.line}</span>
              </p>
            )}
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
