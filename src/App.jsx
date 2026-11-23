import { useEffect, useRef, useState } from 'react'
import ModeSelect from './components/ModeSelect.jsx'
import Game from './components/Game.jsx'
import { LandscapeFrame } from './components/landscapeBlend.js'
import { STORAGE } from './game/constants.js'
import { readStamps } from './game/stamps.js'
import { readBest, saveIfNewBest } from './game/progressStorage.js'
import { loadMutePreference, setMuted } from './audio/context.js'
import { createMotionPermissionRequest, hasTouchInput } from './game/motion.js'

function migrateLegacyBest() {
  try {
    const legacy = readBest(STORAGE.legacy)
    const classic = readBest(STORAGE.classic)
    if (legacy > classic) {
      localStorage.setItem(STORAGE.classic, String(legacy))
    }
  } catch {}
}

export default function App() {
  const [screen, setScreen] = useState('select')
  const [mode, setMode] = useState('classic')
  const [bestClassic, setBestClassic] = useState(0)
  const [bestEndless, setBestEndless] = useState(0)
  const [stamps, setStamps] = useState([])
  const [soundOn, setSoundOn] = useState(true)
  const [practiced, setPracticed] = useState(false)
  const [motionPermission, setMotionPermission] = useState('idle')
  const lastSceneRef = useRef(null)
  const landscapeFrame = useRef(null)
  const portrait = useRef({})
  const motionRequestRef = useRef(null)
  if (!motionRequestRef.current) motionRequestRef.current = createMotionPermissionRequest(setMotionPermission)

  useEffect(() => {
    migrateLegacyBest()
    setBestClassic(readBest(STORAGE.classic))
    setBestEndless(readBest(STORAGE.endless))
    setStamps(readStamps())
    setSoundOn(!loadMutePreference())
    try { setPracticed(localStorage.getItem('zzl_practiced') === '1') } catch {}
  }, [])

  const handleSelect = (m) => {
    setMode(m)
    setScreen('game')
  }

  const handleGameOver = ({ score, mode: m, stampIds }) => {
    if (stampIds) setStamps(stampIds)
    if (m !== 'classic' && m !== 'endless') return false
    const endless = m === 'endless'
    const newBest = saveIfNewBest(STORAGE[m], score, endless ? bestEndless : bestClassic)
    if (newBest) (endless ? setBestEndless : setBestClassic)(score)
    return newBest
  }

  const toggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    setMuted(!next)
  }

  const best = mode === 'endless' ? bestEndless : bestClassic

  return (
    <LandscapeFrame.Provider value={landscapeFrame}>
    <div className="app-root">
      {screen === 'select' ? (
        <ModeSelect
          portrait={portrait}
          stamps={stamps}
          onSelect={handleSelect}
          practiced={practiced}
          soundOn={soundOn}
          onToggleSound={toggleSound}
        />
      ) : (
        <Game
          inheritance={portrait.current.owner}
          key={mode}
          mode={mode}
          lastSceneRef={lastSceneRef}
          best={best}
          onGameOver={handleGameOver}
          onBack={() => setScreen('select')}
          onSelectMode={handleSelect}
          onPracticeComplete={() => {
            setPracticed(true)
            try { localStorage.setItem('zzl_practiced', '1') } catch {}
          }}
          touchDevice={hasTouchInput()}
          motionPermission={motionPermission}
          onRequestMotion={motionRequestRef.current}
          soundOn={soundOn}
          onToggleSound={toggleSound}
        />
      )}
    </div>
    </LandscapeFrame.Provider>
  )
}
