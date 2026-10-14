// Progress is optional: invalid or unavailable browser storage must not prevent play.
export function readBest(key) {
  try {
    const score = Number(localStorage.getItem(key) || 0)
    return Number.isFinite(score) && score >= 0 ? score : 0
  } catch {
    return 0
  }
}

// Decide once, before replacing the old score. The result screen uses this
// same decision even if persistence is unavailable or React updates the HUD.
export function saveIfNewBest(key, score, previousBest) {
  if (!(score > previousBest)) return false
  try { localStorage.setItem(key, String(score)) } catch {}
  return true
}

export function createIdStore(key, knownIds) {
  const valid = new Set(knownIds)
  const normalize = (value) => Array.isArray(value)
    ? [...new Set(value.filter(id => valid.has(id)))]
    : []
  let remembered = []
  let unsaved = false

  function read() {
    try {
      let value
      try {
        value = JSON.parse(localStorage.getItem(key) || '[]')
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error
        value = []
      }
      const stored = normalize(value)
      remembered = unsaved ? [...new Set([...stored, ...remembered])] : stored
    } catch {
      // Storage can be disabled or temporarily unavailable.
    }
    return [...remembered]
  }

  function save(ids) {
    remembered = normalize(ids)
    try {
      localStorage.setItem(key, JSON.stringify(remembered))
      unsaved = false
    } catch {
      unsaved = true
    }
  }

  return { read, save }
}
