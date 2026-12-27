import { useId, useState } from 'react'
import { STAMPS } from '../game/stamps.js'
import './collection.css'

export default function StampWall({ earned }) {
  const [selected, setSelected] = useState(STAMPS[0])
  const detailId = useId()

  return (
    <>
      <div className="stamp-detail" id={detailId} aria-live="polite">
        <span className="stamp-detail__head">
          {selected.name}
          <small>{earned.includes(selected.id) ? '已获得' : '未获得'}</small>
        </span>
        <span>{selected.desc}</span>
      </div>
      <div className="stamp-grid">
        {STAMPS.map((s) => {
          const got = earned.includes(s.id)
          const legendary = s.id === 'zodiac12'
          const active = selected.id === s.id
          return (
            <button
              key={s.id}
              type="button"
              className={`stamp ${got ? 'earned' : 'locked'}${legendary ? ' legendary' : ''}`}
              aria-label={`${s.name}，${got ? '已获得' : '未获得'}`}
              aria-pressed={active}
              aria-controls={detailId}
              aria-describedby={active ? detailId : undefined}
              onClick={() => setSelected(s)}
            >
              <span className="stamp-seal" aria-hidden="true">{s.seal}</span>
              <span className="nm">{s.name}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}
