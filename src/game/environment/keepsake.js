import { ease } from './time.js'

// 竹筒、纸翅按玩具本身的年岁留痕。换手时保留所有修补，只有红绳会再换新。
export function keepsakeAt(years = 0) {
  const age = Math.max(0, years)
  const cord = age < 4 ? age : (age - 4) % 25
  const span = age < 4 ? 4 : 25
  return {
    patina: .67 * (1 - Math.exp(-age / 29)) + .33 * ease(age / 120),
    scratch: ease((age - 3.5) / .4),
    notch: ease((age - 29) / .4),
    knot: ease((age - 4) / .35),
    faded: ease(cord / (span * .8)) * ease((span - cord) / .4),
    upperPatch: ease((age - 19) / .45),
    lowerPatch: ease((age - 74) / .45),
  }
}
