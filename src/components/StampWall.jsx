import { useId, useState } from 'react'
import { STAMPS } from '../game/stamps.js'
import { Rule } from './Silk.jsx'

export default function StampWall({ earned }) {
  const complete = earned.length === STAMPS.length
  const [selected, setSelected] = useState(complete ? STAMPS.at(-1) : STAMPS[0])
  const detailId = useId()

  return (
    <>
      {earned.length === 0 && <p className="collectHint">点一枚印章，看看怎么获得</p>}
      {complete && <p className="collectHint">恭喜，{STAMPS.length} 枚印章已集齐！</p>}
      <div className="sealwall">
        {STAMPS.map((s) => {
          const got = earned.includes(s.id)
          const active = selected.id === s.id
          return (
            <button
              key={s.id}
              type="button"
              className={got ? 'inked' : undefined}
              aria-label={`${s.name}，${got ? '已获得' : '未获得'}`}
              aria-pressed={active}
              aria-controls={detailId}
              aria-describedby={active ? detailId : undefined}
              onClick={() => setSelected(s)}
            >
              <em className="stampFace" aria-hidden="true">{s.seal}</em>
              <span>{s.id === 'zodiac12' ? '集福' : s.name}</span>
            </button>
          )
        })}
      </div>
      <div className="stampinfo" id={detailId} aria-live="polite">
        <Rule>{selected.name} <small>{earned.includes(selected.id) ? '已获得' : '未获得'}</small></Rule>
        <p>{earned.length === 0 && selected.id === 'first' ? '完成一局经典或无尽模式，获得第一枚印章。' : selected.desc}</p>
      </div>
    </>
  )
}
