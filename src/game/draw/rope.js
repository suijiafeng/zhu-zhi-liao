import { clamp } from '../utils.js'
import { swingAxes } from '../swing.js'
import { HANDLE_TIE, rodPose } from '../rod.js'
import { BODY_CENTER, BODY_TIE, REST_ROTATION, rotatePoint } from '../balance.js'
import { FLIGHT_TICKS } from '../constants.js'

// 端点跟随绳眼和竹蝉，绳身的位置与动量只在固定的物理步长内更新。
const LINKS = 14
const CUT = 6
export { HANDLE_TIE }

// 拍线前取将要断开的绳结，断线瞬间它就是回弹的线头。
export function ropeCutPoint(S) {
  return ropePoints(S)[CUT]
}

// 背景动物、绳结和竹知了沿用同一个放飞位置。
export function flightPosition(S) {
  const { cx, cy, orbitX, orbitY, h } = S.layout
  const p = 1 - S.flight / FLIGHT_TICKS
  // 离手后的角速度逐步衰减。在轨道平面先旋转再投影，保证转屏前后连续。
  const rate = S.reducedMotion ? 0 : S.swing?.rate ?? 0
  const drift = rate * 5 * (1 - Math.exp(-p * FLIGHT_TICKS / 5))
  const { rx, ry } = swingAxes(S)
  const dx = S.cicX * Math.cos(drift) - S.cicY * (rx / ry) * Math.sin(drift)
  const dy = S.cicY * Math.cos(drift) + S.cicX * (ry / rx) * Math.sin(drift)
  const x = dx + (Math.cos(S.angle) * orbitX - dx) * p
  const y = dy + (Math.sin(S.angle) * orbitY - dy) * p
  const lift = Math.sin(p * Math.PI)
  const fx = cx + x * (1 - lift) + S.direction * Math.sin(p * (Math.PI * 2) * 1.55) * orbitX * lift
  const fy = cy + y * (1 - lift) - lift * (cy - h * .29)
  return { p, fx, fy }
}

export function toyPose(S, flight) {
  const angle = S.swing?.angle ?? S.angle
  const { orbit, rx, ry } = swingAxes(S)
  const progress = flight?.p ?? 0
  const depth = Math.sin(angle) * orbit * (1 - progress) + Math.sin(S.angle) * progress
  const lift = flight ? 1 + .28 * Math.sin(flight.p * Math.PI) : 1
  const hanging = (1 - orbit) * (1 - progress) ** 8
  const scale = S.layout.toyWidth / 64 * (1 + depth * .10) * lift * (1 - .22 * hanging)
  const pitch = 1 + depth * .04
  const body = S.swing
  const loose = S.broken && body?.loose
  const initial = body?.bodyAngle ?? REST_ROTATION * (1 - orbit)
  const drift = (body?.bodyRate ?? 0) * 5 * (1 - Math.exp(-progress * FLIGHT_TICKS / 5))
  const roll = S.reducedMotion ? 0 : S.direction * Math.sin(progress * Math.PI * 2) * .24
  const rotation = loose ? loose.rotation : (initial + drift) * (1 - progress) ** 8 + roll

  // 绳长约束决定背扣位置，再从背扣反推贴图原点。身体转动不再拖动绳头。
  const tie = {
    x: HANDLE_TIE.x + (flight ? flight.fx - S.layout.cx : S.cicX),
    y: HANDLE_TIE.y + (flight ? flight.fy - S.layout.cy : S.cicY),
  }
  const pin = rotatePoint(BODY_TIE.x * scale, BODY_TIE.y * scale * pitch, rotation)
  const armX = (BODY_CENTER.x - BODY_TIE.x) * scale
  const armY = (BODY_CENTER.y - BODY_TIE.y) * scale * pitch
  const arm = rotatePoint(armX, armY, rotation)
  if (loose) {
    // 断线后重心沿抛物线移动，竹筒绕自身重心旋转。
    const release = rotatePoint(armX, armY, initial)
    tie.x += loose.x * rx + release.x - arm.x
    tie.y += loose.y * ry + release.y - arm.y
  }
  const center = { x: tie.x + arm.x, y: tie.y + arm.y }
  return { depth, scale, pitch, rotation, hanging, tie, center, x: tie.x - pin.x, y: tie.y - pin.y }
}

// 约束相邻绳结之间的距离。两颗漆珠比棉线重，同样的拉力下位移更小。
function relax(a, b, length) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const d = Math.sqrt(dx * dx + dy * dy)
  if (d < .001) return
  const correction = (1 - length / d) / (a.weight + b.weight)
  a.x += dx * correction * a.weight
  a.y += dy * correction * a.weight
  b.x -= dx * correction * b.weight
  b.y -= dy * correction * b.weight
}

function createStrand(dx, dy, sag, across) {
  const nodes = Array.from({ length: LINKS + 1 }, (_, i) => {
    const t = i / LINKS
    return {
      x: dx * t, y: dy * t + sag * across * 4 * t * (1 - t),
      vx: 0, vy: 0,
      weight: i === 0 || i === LINKS ? 0 : i === 5 || i === 10 ? .4 : 1,
    }
  })
  return { nodes, dx, dy, sag, sagV: 0 }
}

export function stepRope(S, flight) {
  if (S.flight && !flight) {
    S.rope = null
    return
  }
  const pose = toyPose(S, flight)
  const { eye } = rodPose(S)
  const dx = pose.tie.x - eye.x
  const dy = pose.tie.y - eye.y
  const dist = Math.max(1, Math.hypot(dx, dy))
  const taut = S.swing && !flight ? clamp(Math.sqrt(S.swing.pull / .11), 0, 1) : clamp(S.speed / .34, 0, 1)
  const ease = taut * taut * (3 - 2 * taut)
  const slack = S.swing && !flight ? Math.max(0, S.swing.lineLength - S.swing.radius) : 0
  const targetSag = Math.min(45, (S.pinched ? 8 : 37 - ease * 34) + slack * 55)
  const across = Math.abs(dx) / dist
  if (!S.rope || (S.rope.cut && !S.broken)) S.rope = createStrand(dx, dy, targetSag, across)
  const r = S.rope
  r.sagV = (r.sagV + (targetSag - r.sag) * .14) * .77
  r.sag = clamp(r.sag + r.sagV, 0, 45)

  // 近乎垂直悬挂时，重力已沿绳方向；横向时才需要较多的弧长余量。
  const sag = r.sag * across
  // 竖直掉落时，多出的线会在旁边形成一个弯，吃力后被拉直。
  const fold = S.direction * Math.min(slack * S.layout.hangLength * .42, 32) * (1 - across)
  const end = S.broken ? CUT : LINKS
  const nodes = r.nodes
  if (!S.broken) {
    r.length = Math.hypot(dist, 2.3 * sag, 2.3 * fold) / LINKS
    nodes[end].x = dx
    nodes[end].y = dy
  } else if (!r.cut) {
    r.cut = true
    r.length = Math.min(12, dist / LINKS)
    for (let i = 1; i <= end; i++) {
      nodes[i].vx = -dx * i / LINKS * .14
      nodes[i].vy = -dy * i / LINKS * .14
    }
  }

  const damping = S.reducedMotion ? 0 : S.broken ? .93 : .72
  const lastFree = S.broken ? end : end - 1
  for (let i = 1; i <= lastFree; i++) {
    const p = nodes[i]
    const t = i / LINKS
    // 扣除端点投影的位移，只积分相对于直绳的速度。横屏高速转动时
    // 端点一帧可跨过好几个绳结，直接按屏幕位移积分会把整根线甩出界。
    p.prevX = p.x + (dx - r.dx) * t
    p.prevY = p.y + (dy - r.dy) * t
    p.x = p.prevX + p.vx * damping
    p.y = p.prevY + p.vy * damping
    if (S.broken) {
      p.y += .62
    } else {
      const bow = 4 * t * (1 - t)
      const spring = (.10 + ease * .27) * p.weight
      const drag = S.reducedMotion ? 0 : bow * (.065 - .05 * ease)
      p.x += (dx * t + fold * bow - p.x) * spring - (dx - r.dx) * drag
      p.y += (dy * t + sag * bow - p.y) * spring - (dy - r.dy) * drag
    }
  }
  r.dx = dx
  r.dy = dy
  // 交替从两端收紧，避免始终偏向最后修正的端点。
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < end; i++) relax(nodes[i], nodes[i + 1], r.length)
    for (let i = end; i > 0; i--) relax(nodes[i - 1], nodes[i], r.length)
  }
  for (let i = 1; i <= lastFree; i++) {
    const p = nodes[i]
    p.vx = clamp(p.x - p.prevX, -10, 10)
    p.vy = clamp(p.y - p.prevY, -10, 10)
  }
}

// 渲染只读。转屏或初次绘制时用静态绳形，下一帧再从新布局开始积分。
export function ropePoints(S, pose = toyPose(S)) {
  const { eye } = rodPose(S)
  const dx = pose.tie.x - eye.x
  const dy = pose.tie.y - eye.y
  const sag = 37 * Math.abs(dx) / Math.max(1, Math.hypot(dx, dy))
  const end = S.broken ? CUT : LINKS
  const points = []
  let length = 0
  for (let i = 0; i <= end; i++) {
    const t = i / LINKS
    const p = S.rope?.nodes[i]
    const x = i === LINKS ? pose.tie.x : eye.x + (p?.x ?? dx * t)
    const y = i === LINKS ? pose.tie.y : eye.y + (p?.y ?? dy * t + sag * 4 * t * (1 - t))
    if (i) length += Math.hypot(x - points[i - 1].x, y - points[i - 1].y)
    points.push({ x, y, z: pose.depth * t, length })
  }
  return points
}

export function ropeBead(points, fraction) {
  const length = points.at(-1).length * fraction
  const end = points.findIndex(p => p.length >= length)
  if (end <= 0) return points[0]
  const a = points[end - 1], b = points[end]
  const t = (length - a.length) / Math.max(1e-8, b.length - a.length)
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }
}
