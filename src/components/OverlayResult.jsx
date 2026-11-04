import { TITLES } from '../game/constants.js'
import ActionIcon from './ActionIcon.jsx'

export default function OverlayResult({ result, onRetry, onBack }) {
  const stats = result.stats || {}
  const next = TITLES.find(([score]) => result.score < score)
  const highlights = [
    ['最高连击', result.maxCombo],
    ['守盹', stats.naps],
    ['对唱', stats.duets],
    ['吓退野猫', stats.cats],
    ['接住金蝉', stats.golden],
    ['放飞', stats.flights],
    ['接蝉', stats.catches],
    ['金区妙接', stats.goldCatches],
    ['狂欢', stats.feverN],
  ].filter(([, count]) => count > 0)

  return (
    <div className="overlay result-overlay" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div className="overlay-card">
        <h2 id="result-title">{result.title}</h2>
        <p className="result-score">
          <strong>{result.score}</strong> 分
          {result.newBest && <span className="newbest">新纪录</span>}
        </p>
        {result.mode === 'endless' && (
          <p className="result-meta">{result.survived} 秒 · {result.reason}</p>
        )}
        {result.newStamps?.length > 0 && (
          <p className="new-stamps">
            新印章
            {result.newStamps.map(stamp => <span key={stamp.id}>{stamp.name}</span>)}
          </p>
        )}
        <details className="result-details">
          <summary>本局详情</summary>
          {result.mod && <p>{result.mod.name}{result.mod.mult > 1 && ` · 得分 ×${result.mod.mult}`}</p>}
          {highlights.length > 0 && (
            <p className="stats-line">
              {highlights.map(([label, count]) => <span key={label}>{label} {count}</span>)}
            </p>
          )}
          {next && <p>距「{next[1]}」还差 {next[0] - result.score} 分</p>}
        </details>
        <div className="overlay-actions">
          <button type="button" className="btn btn-primary" autoFocus onClick={onRetry}>
            <ActionIcon action="retry" />
            <span>再来一局</span>
          </button>
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <ActionIcon action="home" />
            <span>换模式</span>
          </button>
        </div>
      </div>
    </div>
  )
}
