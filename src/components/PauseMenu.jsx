import { practiceGoal } from './PracticeHud.jsx'
import { Button, Panel, Stats } from './Silk.jsx'
import SoundToggle from './SoundToggle.jsx'

const modeNames = { classic: '经典模式', endless: '无尽模式', practice: '练习模式', leisure: '闲甩' }

export default function PauseMenu({ mode, hud, scene, modName, onResume, onRestart, onBack, soundOn, onToggleSound }) {
  const leisure = mode === 'leisure'
  return (
    <Panel kind="pause" title="已暂停" cover="kitten" describedBy={leisure ? undefined : 'pause-note'}
      intro={<p className="high">{modeNames[mode]} · {leisure && modName + ' · '}{scene}</p>}
      corner={<SoundToggle on={soundOn} onToggle={onToggleSound} />}>
      {(mode === 'classic' || mode === 'endless') && (
        <Stats data={[
          ['本局得分', hud.score],
          [mode === 'classic' ? '剩余时间' : '存活时间', hud.time, '秒'],
        ]} />
      )}
      {mode === 'practice' && <p className="task">第 {hud.step + 1} 步　{practiceGoal(hud)}</p>}
      {!leisure && <p className="note" id="pause-note">重开或退出会丢失本局进度</p>}
      <Button main autoFocus onClick={onResume}>{mode === 'practice' ? '继续练习' : '继续游戏'}</Button>
      <div className="low">
        <button type="button" onClick={onRestart}>重新开始</button>
        <button type="button" onClick={onBack}>{mode === 'practice' ? '退出练习' : '返回首页'}</button>
      </div>
    </Panel>
  )
}
