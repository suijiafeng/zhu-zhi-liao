// 首页和对局共用同一张握竿原画，以及红线结和掌心确定的竿轴。
export const KNOT = { x: 833, y: 108 }
export const GRIP = { x: 490, y: 940 }
export const GRIP_ANGLE = Math.atan2(KNOT.x - GRIP.x, GRIP.y - KNOT.y)
export const GRIP_LENGTH = Math.hypot(KNOT.x - GRIP.x, GRIP.y - KNOT.y)

// 右岸的钓位和经过的船夫也需要避开首页握竿的手。
export function homeGrip(w, h) {
  const narrow = w / h < .85
  const x = w * .5 - Math.min(w * .052, h * .038)
  const y = h * (narrow ? .327 : .315)
  const dx = (narrow ? w * .858 : w * .5 + h * .43) - x
  const dy = h * (narrow ? .745 : .88) - y
  return { narrow, x, y, dx, dy }
}
