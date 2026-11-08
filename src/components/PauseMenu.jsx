import { Icon } from './Icon.jsx'
import SoundToggle from './SoundToggle.jsx'

export default function PauseMenu({ mode, hud, scene, modName, onResume, onRestart, onBack, soundOn, onToggleSound }) {
  return (
    <div className="overlay pause-overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title" aria-describedby={mode !== 'leisure' ? 'pause-note' : undefined}>
      <div className="overlay-card pause-card">
        <div className="dialog-heading">
          <h2 id="pause-title">已暂停</h2>
          <SoundToggle on={soundOn} onToggle={onToggleSound} />
        </div>
        <p className="pause-status">{mode === 'leisure' && modName + '　'}{scene}</p>
        {mode === 'classic' || mode === 'endless' ? (
          <p className="pause-status">
            得分 {hud.score} · {mode === 'classic' ? '剩余' : '存活'} {hud.time} 秒
          </p>
        ) : null}
        {mode !== 'leisure' && <p id="pause-note">重开或退出会丢失本局进度</p>}
        <div className="overlay-actions">
          <button type="button" className="btn btn-primary" autoFocus onClick={onResume}>继续游戏</button>
          <button type="button" className="btn btn-ghost" onClick={onRestart}>重新开始</button>
          <button type="button" className="btn btn-ghost" onClick={onBack}>{mode === 'practice' ? '退出练习' : '返回首页'}</button>
        </div>
      </div>
    </div>
  )
}
