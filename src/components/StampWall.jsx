import { useId, useState } from 'react'
import { STAMPS } from '../game/stamps.js'
import { Rule } from './Silk.jsx'

export default function StampWall({ earned }) {
  const [selected, setSelected] = useState(STAMPS[0])
  const detailId = useId()

  return (
    <>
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
        <Rule>{selected.name}</Rule>
        <p>{earned.includes(selected.id) ? '已获得' : '未获得'} · {selected.desc}</p>
      </div>
    </>
  )
}
