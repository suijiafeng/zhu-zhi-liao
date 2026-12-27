import { PRACTICE_STEPS } from '../game/modes/practice.js'

export default function PracticeHud({ hud }) {
  const index = hud.step ?? 0
  const goal = index === 2 && hud.faster ? '回到绿区'
    : index === 4 && hud.launched ? '已放飞' : PRACTICE_STEPS[index]
  return (
    <header className="practice-hud">
      <div className="practice-copy">
        <div className="practice-instruction" aria-live="polite" aria-atomic="true">
          <span className="practice-step">练习 {index + 1} / {PRACTICE_STEPS.length}</span>
          <strong>{goal}</strong>
        </div>
        <div role="progressbar" aria-label="当前步骤进度" aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={Math.floor((hud.progress || 0) * 100)} className="practice-progress">
          <i style={{ width: `${(hud.progress || 0) * 100}%` }} />
        </div>
      </div>
    </header>
  )
}

export function PracticeComplete({ onSelect, onBack }) {
  return (
    <div className="overlay practice-complete" role="dialog" aria-modal="true" aria-labelledby="practice-title">
      <div className="overlay-card">
        <h2 id="practice-title">练习完成</h2>
        <div className="practice-choices">
          <button className="btn btn-primary" type="button" autoFocus onClick={() => onSelect('classic')}>经典模式</button>
          <button className="btn btn-ghost" type="button" onClick={() => onSelect('endless')}>无尽模式</button>
          <button className="btn btn-ghost" type="button" onClick={() => onSelect('leisure')}>闲甩</button>
          <button className="btn btn-ghost" type="button" onClick={onBack}>返回首页</button>
        </div>
      </div>
    </div>
  )
}
