import { PRACTICE_STEPS } from '../game/modes/practice.js'

export default function PracticeHud({ hud, onBack }) {
  const index = hud.step ?? 0
  const step = PRACTICE_STEPS[index]
  const detail = index === 2 && hud.faster ? '现在减速，回到绿色区' :
    index === 4 && hud.launched ? '竹知了飞起来了，等它落回来' : step.detail
  return (
    <header className="practice-hud">
      <button className="practice-exit" type="button" onClick={onBack}>跳过练习</button>
      <div className="practice-copy">
        <span className="practice-step">练习 {index + 1} / 5</span>
        <strong key={index}>{step.title}</strong>
        <span className="practice-detail" aria-live="polite">{detail}</span>
        <div role="progressbar" aria-label="当前步骤进度" aria-valuemin={0} aria-valuemax={100}
          aria-valuenow={Math.round((hud.progress || 0) * 100)} className="practice-progress">
          <i style={{ width: `${(hud.progress || 0) * 100}%` }} />
        </div>
      </div>
    </header>
  )
}

export function PracticeComplete({ onSelect, onBack }) {
  return (
    <div className="overlay practice-complete">
      <div className="overlay-card">
        <p className="overlay-kicker">练习完成</p>
        <h2>你已经会甩竹知了了</h2>
        <p className="practice-finish-note">松香与棉线摩擦发声，画圈的快慢就是它的节奏。接下来想怎么玩？</p>
        <div className="practice-choices">
          <button type="button" onClick={() => onSelect('classic')}><strong>经典</strong><span>60 秒稳节奏，赢得欢呼和分数</span></button>
          <button type="button" onClick={() => onSelect('endless')}><strong>无尽</strong><span>越甩越难，断线或散场即结束</span></button>
          <button type="button" onClick={() => onSelect('leisure')}><strong>闲甩</strong><span>不赶时间，听蝉鸣与树梢回应</span></button>
        </div>
        <button className="btn btn-ghost" type="button" onClick={onBack}>返回首页</button>
      </div>
    </div>
  )
}
