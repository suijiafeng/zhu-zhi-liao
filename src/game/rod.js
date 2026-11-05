import { orbitAxes } from './orbit.js'

const REST_ANGLE = .35
export const HANDLE_TIE = { x: 8 * Math.sin(REST_ANGLE), y: -8 * Math.cos(REST_ANGLE) }

// 小圈近似一比一，大圈平滑压进可活动范围，避免手指拖到屏外时拉飞竹蝉。
// 按住不动时保留指向，只有松手后才回中。
export function stepHand(S) {
  const hand = S.hand
  if (!hand) return
  const { h, cy, hangLength, toyWidth } = S.layout
  const { orbitX, orbitY } = orbitAxes(S)
  const point = hand.point
  let x = 0, y = 0
  if (point) {
    x = point.distance * Math.cos(point.angle)
    y = point.distance * Math.sin(point.angle)
    const spanX = Math.min(90, orbitX * .31)
    const clearance = h - 218 - cy - hangLength * .91 - toyWidth * .31
    const spanY = Math.min(orbitY * .36, Math.max(20, clearance))
    const scale = 1 / Math.hypot(1, x / spanX, y / spanY)
    x *= scale
    y *= scale
  }
  const follow = S.reducedMotion ? 1 : point ? .53 : .23
  hand.hold += ((point ? 1 : 0) - hand.hold) * follow
  hand.x += (x - hand.x) * follow
  hand.y += (y - hand.y) * follow
}

// 握柄固定，由铜环位置反求杆身投影的长度和倾角。竹身弯曲的部分
// 也计入端点，确保缠线、节拍圈和绳头落在同一个位置。
export function rodPose(S) {
  const restLength = Math.min(335, (S.layout.h - S.layout.cy) * .78)
  const baseX = -restLength * Math.sin(REST_ANGLE)
  const baseY = restLength * Math.cos(REST_ANGLE)
  const bend = S.reducedMotion ? 0 : S.swing?.bend ?? 0
  const flex = .26 * bend
  const sway = bend * (1 - .84 * (S.hand?.hold ?? 0))
  const dx = (S.hand?.x ?? 0) + sway * Math.cos(REST_ANGLE)
  const dy = (S.hand?.y ?? 0) + sway * Math.sin(REST_ANGLE)
  const eye = { x: HANDLE_TIE.x + dx, y: HANDLE_TIE.y + dy }
  const x = eye.x - baseX, y = baseY - eye.y
  const reach = Math.sqrt(x * x + y * y - flex * flex)
  const angle = Math.atan2(x, y) - Math.atan2(flex, reach)
  return { restLength, length: reach - 8, baseX, baseY, angle, flex, eye, dx, dy }
}
