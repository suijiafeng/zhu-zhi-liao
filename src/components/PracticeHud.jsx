import { PRACTICE_STEPS } from '../game/modes/practice.js'
import { Button, Panel } from './Silk.jsx'

export function practiceGoal({ step = 0, faster, launched }) {
  if (step === 2 && faster) return '回到绿区'
  if (step === 4 && launched) return '已放飞'
  return PRACTICE_STEPS[step]
}

export default function PracticeHud({ hud }) {
  const index = hud.step ?? 0
  const goal = practiceGoal(hud)
  return (
    <header className="practice-hud">
      <div className="practice-copy">
        <div className="practice-instruction" aria-live="polite" aria-atomic="true">
          <span className="practice-step">
            练习 {index + 1} / {PRACTICE_STEPS.length}
            <span className="practice-beads" aria-hidden="true">
              {PRACTICE_STEPS.map((name, i) => (
                <i key={name} data-done={i < index} data-current={i === index} />
              ))}
            </span>
          </span>
          <strong key={goal}>{goal}</strong>
        </div>
        <div role="progressbar" aria-label="当前步骤进度" aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={Math.floor((hud.progress || 0) * 100)} className="practice-progress">
          <i key={index} style={{ transform: `scaleX(${hud.progress || 0})` }} />
        </div>
      </div>
    </header>
  )
}

export function PracticeComplete({ onSelect, onBack }) {
  return (
    <Panel kind="complete" title="练习完成" cover="toy"
      intro={<p className="high">五步练习全部完成</p>}>
      <div className="steps">
        {['起甩', '控速', '加速', '掐线', '放飞'].map(name => (
          <div key={name}><span aria-hidden="true">✓</span>{name}</div>
        ))}
      </div>
      <Button main autoFocus onClick={() => onSelect('classic')}>经典模式</Button>
      <div className="low">
        <button type="button" onClick={() => onSelect('endless')}>无尽模式</button>
        <button type="button" onClick={() => onSelect('leisure')}>闲甩</button>
        <button type="button" onClick={onBack}>返回首页</button>
      </div>
    </Panel>
  )
}
