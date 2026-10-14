import { ROUND_TIME } from '../game/constants.js'
import SoundToggle from './SoundToggle.jsx'

export default function OverlayReady({ mode, onStart, onBack, touchDevice, motionPermission, onRequestMotion, soundOn, onToggleSound }) {
  const isEndless = mode === 'endless'
  const leisure = mode === 'leisure'
  const motionLabel = motionPermission === 'granted' ? '摇一摇权限已允许'
    : motionPermission === 'pending' ? '正在请求摇一摇权限'
    : motionPermission === 'denied' ? '未启用摇一摇 · 可重试'
    : '可选：启用摇一摇'

  return (
    <div className="overlay">
      <div className="overlay-card">
        <div className="ready-heading">
          <p className="overlay-kicker">{leisure ? '自在把玩' : isEndless ? '无尽模式' : '经典演奏会'}</p>
          <SoundToggle on={soundOn} onToggle={onToggleSound} />
        </div>
        <h2>{leisure ? '闲时听蝉鸣' : isEndless ? '能甩多久算多久' : '六十秒庙会一曲'}</h2>
        {leisure ? (
          <p className="leisure-intro">绕着竹棒画圈，听蝉声随快慢变化。甩上一会儿，再慢下来或掐线，听听树梢有没有回应。</p>
        ) : <ul className="rules">
          <li>按住画面绕中心画圈，把转速稳住在绿色甜蜜区</li>
          <li>甩进红区会断线；野猫来时冲进橙区吓走它</li>
          <li>掐线（按钮 / 空格）立刻消音；绿区蓄满后{touchDevice ? '点放飞' : '点击放飞或按 F'}
            {motionPermission === 'granted' ? (
              <span className="motion-option motion-option--status" role="status">{motionLabel}</span>
            ) : motionPermission !== undefined && (
              <button type="button" className="motion-option" onClick={onRequestMotion}
                disabled={motionPermission === 'pending'}>
                {motionLabel}
              </button>
            )}
          </li>
          <li>每局随机彩头；金蝉闪过时稳住绿区接住</li>
          {isEndless && <li>断线或观众散场即结束，难度会随时间抬升</li>}
        </ul>}
        <div className="overlay-actions">
          <button type="button" className="btn btn-primary" onClick={onStart}>
            {leisure ? '开始闲甩' : isEndless ? '开始无尽' : `开演（${ROUND_TIME} 秒）`}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            返回
          </button>
        </div>
      </div>
    </div>
  )
}
