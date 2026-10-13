import { STAMPS } from '../game/stamps.js'
import StampWall from './StampWall.jsx'
import ModCodex from './ModCodex.jsx'

export default function ModeSelect({ bestClassic, bestEndless, stamps, onSelect, practiced }) {
  return (
    <div className="mode-select">
      <div className="mode-select__bg" aria-hidden />
      <div className="mode-select__inner">
        <header className="brand">
          <h1 className="brand-name">竹知了</h1>
          <p className="brand-tag">甩起来，听它哇哇地叫</p>
        </header>

        <button type="button" className="practice-entry" onClick={() => onSelect('practice')}>
          <span>{practiced ? '再练一甩' : '先练一甩'}</span>
          <small>五个小动作，学会怎么玩</small>
        </button>
        <div className="mode-grid">
          <button type="button" className="mode-card" onClick={() => onSelect('classic')}>
            <span className="mode-card__label">经典</span>
            <span className="mode-card__desc">60 秒内稳住绿区，收获欢呼与得分</span>
            <span className="mode-card__best">最高 {bestClassic}</span>
          </button>
          <button type="button" className="mode-card mode-card--alt" onClick={() => onSelect('endless')}>
            <span className="mode-card__label">无尽</span>
            <span className="mode-card__desc">逐渐变难，断线或观众散场即结束</span>
            <span className="mode-card__best">最高 {bestEndless}</span>
          </button>
          <button type="button" className="mode-card mode-card--leisure" onClick={() => onSelect('leisure')}>
            <span className="mode-card__label">闲甩</span>
            <span className="mode-card__desc">不赶时间 · 听蝉鸣，等树梢回应</span>
          </button>
        </div>

        <details className="collect-panel">
          <summary>
            印章收集 <span className="count">{stamps.length}/{STAMPS.length}</span>
          </summary>
          <StampWall earned={stamps} />
        </details>

        <details className="collect-panel">
          <summary>彩头图鉴</summary>
          <ModCodex />
        </details>

        <p className="mode-hint">画圈甩蝉 · 绿区蓄满可放飞 · 手机与网页均可畅玩</p>
      </div>
    </div>
  )
}
