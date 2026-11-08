import { TITLES } from '../game/constants.js'
import { Button, Panel, Rule, Stats } from './Silk.jsx'

export default function OverlayResult({ result, onRetry, onBack }) {
  const { score, mod, newStamps, maxCombo } = result
  const stats = result.stats || {}
  const next = TITLES.find(([threshold]) => score < threshold)
  const highlights = [
    ['守盹', stats.naps],
    ['对唱', stats.duets],
    ['吓退野猫', stats.cats],
    ['接住金蝉', stats.golden],
    ['接蝉', stats.catches],
    ['金区妙接', stats.goldCatches],
  ].filter(([, count]) => count > 0)

  return (
    <Panel kind="finish" title={result.title} cover="cup">
      <div className="score">
        {score}<small>分</small>
        {result.newBest && <span>新纪录</span>}
      </div>
      {result.mode === 'endless' && (
        <p className="high">存活 {result.survived} 秒 · {result.reason}</p>
      )}
      <Stats data={[
        ['最高连击', maxCombo ?? 0, '拍'],
        ['放飞', stats.flights ?? 0, '次'],
        ['狂欢', stats.feverN ?? 0, '次'],
      ]} />
      {newStamps?.length > 0 && (
        <div className="winnings">
          <Rule>新印章</Rule>
          <div>
            {newStamps.map(stamp => (
              <span className="won" key={stamp.id}>
                <em className="stampFace" aria-hidden="true">{stamp.seal}</em>
                {stamp.name}
              </span>
            ))}
          </div>
        </div>
      )}
      <details>
        <summary>本局详情</summary>
        {mod && <p>{mod.name}{mod.mult > 1 && ` · 得分 ×${mod.mult}`}</p>}
        {highlights.length > 0 && (
          <div className="rest">
            {highlights.map(([label, count]) => <span key={label}>{label} {count}</span>)}
          </div>
        )}
        {next && <p>距「{next[1]}」还差 {next[0] - score} 分</p>}
      </details>
      <div className="buttons">
        <Button onClick={onBack}>换模式</Button>
        <Button main autoFocus onClick={onRetry}>再来一局</Button>
      </div>
    </Panel>
  )
}
