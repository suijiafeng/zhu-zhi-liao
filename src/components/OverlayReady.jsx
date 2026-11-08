import { ROUND_TIME } from '../game/constants.js'
import { Button, Panel, Rule } from './Silk.jsx'
import { LineIcon } from './Icon.jsx'

const scenarioArt = {
  night: 'lamp', moon: 'lamp', newyear: 'lamp', peak: 'lamp',
  lake: 'boat', stream: 'boat', river: 'fish', sea: 'fish',
  wind: 'fan', sun: 'fan', lazy: 'kitten', dawn: 'house', hardcore: 'target',
}

const motionOptions = {
  idle: ['开启', '也可以直接点「放飞」'],
  pending: ['等待中', '等待授权，仍可点按放飞'],
  denied: ['重试', '未获授权，仍可点按放飞'],
  granted: ['已开启', '蓄满后摇动手机即可放飞'],
}

function MotionOption({ permission, onRequest }) {
  const [label, hint] = motionOptions[permission]
  const canRequest = permission === 'idle' || permission === 'denied'
  return (
    <div className={`motion ${permission}`}>
      <div role="status">
        <b>摇一摇放飞</b>
        <p>{hint}</p>
      </div>
      <button type="button" aria-label={`${label}摇一摇放飞`} aria-disabled={!canRequest}
        onClick={canRequest ? onRequest : undefined}>{label}</button>
    </div>
  )
}

export default function OverlayReady({ mode, mod, onStart, onBack, touchDevice, motionPermission, onRequestMotion, best }) {
  const endless = mode === 'endless'
  const art = scenarioArt[mod.id] ?? (endless ? 'fish' : 'toy')
  const challenge = endless ? '挑战生存时长' : '限时挑战'

  return (
    <Panel kind="begin" title={endless ? '无尽模式' : '经典模式'} cover={art}
      intro={<p className="high">{best > 0 ? '最高分 ' + best : challenge}</p>}
      actions={<>
        <Button onClick={onBack}>返回</Button>
        <Button main autoFocus onClick={onStart}>开演{!endless && <small>{ROUND_TIME} 秒</small>}</Button>
      </>}>
      <div className="scenario">
        <div>
          <Rule>本局彩头</Rule>
          <h3>{mod.name}</h3>
          <p>{mod.desc}</p>
        </div>
        {mod.mult > 1 && <span className="rate">得分 <b>×{mod.mult}</b></span>}
      </div>
      <details>
        <summary><LineIcon name="help" />怎么玩</summary>
        <ul>
          <li>按住画面绕竿梢画圈，让下方弧线上的光点留在绿区得分、蓄力。</li>
          <li>进入红区时放慢，避免断线。</li>
          <li>按住「掐线」{!touchDevice && '或空格键'}消音，蓄满后点「放飞」{!touchDevice && '或按 F 键'}。</li>
          <li>再按一次接蝉，绿区加分，金区翻倍。</li>
          <li>在亮橙区吓退野猫，在绿区接住金蝉。</li>
          {endless && <li>难度逐渐增加，断线或得分下方的欢呼条耗尽时结束。</li>}
        </ul>
      </details>
      {motionPermission !== undefined && (
        <MotionOption permission={motionPermission} onRequest={onRequestMotion} />
      )}
    </Panel>
  )
}
