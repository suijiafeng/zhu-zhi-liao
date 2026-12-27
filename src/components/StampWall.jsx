import { useId, useState } from 'react'
import { STAMPS } from '../game/stamps.js'
import './collection.css'

export default function StampWall({ earned }) {
  const [selectedId, setSelectedId] = useState(null)
  const detailId = useId()
  const selected = STAMPS.find(s => s.id === selectedId)

  return (
    <>
      <div className="stamp-detail" id={detailId} aria-live="polite">
        {selected ? (
          <>
            <span className="stamp-detail__head">
              <span aria-hidden="true">{selected.icon}</span> {selected.name}
              <small>{earned.includes(selected.id) ? '已获得' : '未获得'}</small>
            </span>
            <span className="stamp-detail__desc">{selected.desc}</span>
          </>
        ) : <span className="stamp-detail__empty">点一枚印章，看看怎么获得</span>}
      </div>
      <div className="stamp-grid">
        {STAMPS.map((s) => {
          const got = earned.includes(s.id)
          const legendary = s.id === 'zodiac12'
          const active = selectedId === s.id
          return (
            <button
              key={s.id}
              type="button"
              className={`stamp ${got ? 'earned' : 'locked'}${legendary ? ' legendary' : ''}`}
              aria-label={`${s.name}，${got ? '已获得' : '未获得'}`}
              aria-pressed={active}
              aria-controls={detailId}
              aria-describedby={active ? detailId : undefined}
              onClick={() => setSelectedId(active ? null : s.id)}
            >
              <span className="ico" aria-hidden="true">{s.icon}</span>
              <span className="nm">{s.name}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}
