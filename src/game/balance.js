import { clamp } from './utils.js'

// 与竹蝉原画共用 64 单位的局部坐标。背扣靠近翅根，竹筒和蝉头比纸翅重。
export const BODY_TIE = { x: -1, y: 1.5 }
export const BODY_CENTER = { x: 8, y: 6 }
const armX = BODY_CENTER.x - BODY_TIE.x
const armY = BODY_CENTER.y - BODY_TIE.y
const GYRATION_RADIUS = 13
export const REST_ROTATION = Math.atan2(armX, armY)

export function rotatePoint(x, y, angle) {
  const c = Math.cos(angle), s = Math.sin(angle)
  return { x: x * c - y * s, y: x * s + y * c }
}

// 在随背扣平移的参考系里，重力减去挂点加速度才是实际使身体摆动的力。
// 自由落体时二者抵消。按平行轴定理计算绕背扣的转动惯量（质量约去）。
export function stepBalance(m, layout, gravity, ax, ay, dt) {
  const depth = Math.sin(m.angle) * m.orbit
  const unit = layout.toyWidth / 64 * (1 + depth * .10) * (.78 + .22 * m.orbit) / layout.hangLength
  const arm = rotatePoint(armX, armY * (1 + depth * .04), m.bodyAngle)
  const inertia = GYRATION_RADIUS ** 2 + arm.x ** 2 + arm.y ** 2
  const fx = -ax, fy = gravity - ay
  // 突然拉紧时限制冲击。甩开后纸翅受风趋向平展，停下后只剩重力回正。
  const impulseLimit = .019 / Math.max(.019, Math.hypot(fx, fy))
  const torque = (arm.x * fy - arm.y * fx) * impulseLimit
  const wind = Math.max(m.orbit, clamp((Math.hypot(m.vx, m.vy) - .07) / .12, 0, 1))
  const air = .14 * wind ** 2 * Math.sin(m.bodyAngle)
  const damping = .105 + .32 * wind
  // 背扣处的绑线在极限位置逐渐吃力，防止竹筒翻过绳头。
  const binding = .28 * (m.bodyAngle - clamp(m.bodyAngle, -.56, 2.02))
  const acceleration = torque / (inertia * unit) - air - binding - damping * m.bodyRate
  m.bodyRate = clamp(m.bodyRate + acceleration * dt, -.16, .16)
  m.bodyAngle += m.bodyRate * dt
}
