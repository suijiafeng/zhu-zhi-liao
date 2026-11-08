import { COMBO_SHIELD_AT } from '../game/constants.js'
import { hasTouchInput } from '../game/motion.js'
import { Button, Panel } from './Silk.jsx'

function Lesson({ title, icon, children }) {
  return (
    <div>
      <svg className="how" aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor"
        strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
        {icon}
      </svg>
      <div>
        <h3>{title}</h3>
        <p>{children}</p>
      </div>
    </div>
  )
}

export default function Guide({ close, onPractice, practiced }) {
  return (
    <Panel home close={close} title="玩法说明" kind="guide">
      <div className="lessons" role="region" aria-label="玩法要点" tabIndex={0}>
        <Lesson title="绕竿画圈" icon={<>
          <path d="M32 11 A15 15 0 1 1 20 9M17 5l5 4-4 6"/>
          <path d="M34 19a11 11 0 0 1-10 16" opacity=".5" strokeDasharray="1 3"/>
          <path className="accent" d="m24 23 15 20" strokeWidth="3.2"/>
          <circle cx="24" cy="23" r="3.1" className="accent" fill="currentColor"/>
        </>}>
          按住画面绕竿梢画圈，光点进红区就放慢。
        </Lesson>
        <Lesson title="稳在绿区" icon={<>
          <path d="M6 33a19 19 0 0 1 36 0M8 36h32M12 30l2 1m3-9 1 2m6-4v2m10 8 2-1"/>
          <path className="accent" strokeWidth="2.2" d="m24 32 9-12M26 11q6 0 11 5"/>
          <circle cx="24" cy="32" r="2.5" className="accent" fill="currentColor"/>
        </>}>
          光点在绿区每半秒得一拍，连击 {COMBO_SHIELD_AT} 拍获得护盾。
        </Lesson>
        <Lesson title="掐线与放飞" icon={<>
          <path d="M13 24c-8-3-8-16-4-16 4 0 11 6 14 14M35 24c8-3 8-16 4-16-4 0-11 6-14 14M17 23l-6-10m20 10 6-10"/>
          <path d="M20 21h8l1 5-5 11-5-11zM20 26h8m-6 4h4M21 20l-1-5m7 5 1-5" className="accent"/>
          <path d="M15 31v5m18-5v5m-9 4v3" strokeWidth="1.3"/>
        </>}>
          {hasTouchInput()
            ? '按住「掐线」消音。蓄满后点「放飞」或摇一摇，再点「接蝉」。'
            : '按住空格或「掐线」消音。蓄满后按 F 放飞，再按 F 接蝉。'}
        </Lesson>
        <Lesson title="闲甩听蝉" icon={<>
          <path d="M6 38q6-7 17-14 9-6 12-13M13 31C8 18 20 13 31 12q6-1 10-5-1 24-18 26l-7-1M20 26l2-8m3 9 7-3"/>
          <path className="accent" d="M7 23q4-11 15-14M5 15q2-5 8-7"/>
        </>}>
          甩响竹蝉再停下，听树梢的野蝉回应。
        </Lesson>
      </div>
      <Button main onClick={onPractice}>{practiced ? '再练一次' : '开始练习'}</Button>
    </Panel>
  )
}
