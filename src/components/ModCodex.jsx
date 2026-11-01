import { groupedMods } from '../game/scenarios.js'
import './collection.css'

export default function ModCodex({ seen }) {
  return (
    <div className="collection-codex">
      {groupedMods().map(({ key, label, mods }, index) => {
        const count = mods.filter((mod) => seen.has(mod.id)).length
        return (
          <details className="collection-group" key={key} open={index === 0}>
            <summary>
              {label}
              <span>已遇 {count}/{mods.length}</span>
            </summary>
            <ul className="collection-list">
              {mods.map(({ id, name, desc, mult }) => {
                const collected = seen.has(id)
                return (
                  <li className="collection-entry" key={id} data-collected={collected}>
                    <div className="collection-name">
                      <strong>{name}</strong>
                      {collected && <span>已遇</span>}
                      {mult > 1 && <span>得分 ×{mult}</span>}
                    </div>
                    <p>{desc}</p>
                  </li>
                )
              })}
            </ul>
          </details>
        )
      })}
    </div>
  )
}
