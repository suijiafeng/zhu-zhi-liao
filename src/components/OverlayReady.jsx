import { ROUND_TIME } from '../game/constants.js'
import { Icon } from './Icon.jsx'

export default function OverlayReady({ mode, mod, onStart, onBack, touchDevice, motionPermission, onRequestMotion, best }) {
  const endless = mode === 'endless'
  const motionLabel = motionPermission === 'granted' ? '摇一摇放飞已开启'
    : motionPermission === 'pending' ? '等待授权'
    : motionPermission === 'denied' ? '摇一摇未开启，点此重试'
    : '开启摇一摇放飞'

  return (
    <div className="overlay ready-overlay" role="dialog" aria-modal="true" aria-labelledby="ready-title">
      <div className="overlay-card ready-card">
        <div className="ready-heading">
          <h2 id="ready-title">{endless ? '无尽模式' : '经典模式'}</h2>
          {best > 0 && <span className="ready-best"><Icon name="trophy" />最高 {best}</span>}
        </div>
        <div className="ready-scenario">
          <div>
            <strong>{mod.name}</strong>
            <p>{mod.desc}</p>
          </div>
          {mod.mult > 1 && <span>得分 ×{mod.mult}</span>}
        </div>
        <details className="ready-rules">
          <summary>怎么玩</summary>
          <ul className="rules">
            <li>绕竹棒画圈，让下方弧线上的光点留在绿区得分并蓄力</li>
            <li>进红区就放慢，免得断线</li>
            <li>按住右下角手势{!touchDevice && '或空格键'}掐线消音，左下角光圈蓄满后点蝉翼放飞{!touchDevice && '或按 F 键'}</li>
            <li>放飞后再按一次接蝉，绿区加分，金区翻倍</li>
            <li>亮橙区吓退野猫，绿区接金蝉</li>
            {endless && <li>难度逐渐增加，断线或得分下方的欢呼条耗尽就结束</li>}
          </ul>
        </details>
        {motionPermission === 'granted' ? (
          <span className="motion-option" role="status">{motionLabel}</span>
        ) : motionPermission !== undefined && (
          <button type="button" className="motion-option" onClick={onRequestMotion} disabled={motionPermission === 'pending'}>{motionLabel}</button>
        )}
        <div className="overlay-actions">
          <button type="button" className="btn btn-primary" autoFocus onClick={onStart}>
            {endless ? '开演' : `开演（${ROUND_TIME} 秒）`}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onBack}>返回</button>
        </div>
      </div>
    </div>
  )
}
