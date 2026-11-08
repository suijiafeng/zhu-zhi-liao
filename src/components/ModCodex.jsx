import { groupedMods, MODS } from '../game/scenarios.js'

export default function ModCodex({ seen }) {
  return (
    <>
      {seen.size === 0 && <p className="collectHint">每局结束后，遇过的彩头会在这里点亮</p>}
      {seen.size === MODS.length && <p className="collectHint">{MODS.length} 种彩头都遇到过了！</p>}
      <div className="scrollList">
        {groupedMods().map(({ key, label, mods }, index) => {
          const count = mods.filter((mod) => seen.has(mod.id)).length
          return (
            <details key={key} open={index === 0}>
              <summary>
                {label}
                <small>已遇 {count}/{mods.length}</small>
              </summary>
              {mods.map(({ id, name, desc, mult }) => {
                const collected = seen.has(id)
                return (
                  <div className="entry" key={id}>
                    <i className={collected ? 'saw' : undefined} role="img" aria-label={collected ? '已遇' : '未遇'}>
                      {collected ? '✓' : '–'}
                    </i>
                    <div><h3>{name}</h3><p>{desc}</p></div>
                    {mult > 1 && <b>×{mult}</b>}
                  </div>
                )
              })}
            </details>
          )
        })}
      </div>
    </>
  )
}
