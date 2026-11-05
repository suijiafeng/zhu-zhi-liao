import { clamp } from './utils.js'
import { orbitAxes } from './orbit.js'
import { rodPose, stepHand } from './rod.js'
import { REST_ROTATION, stepBalance } from './balance.js'

const GRAVITY = .0058
const SUBSTEPS = 4

// 慢甩时在竖直面里自由摆动，转速够高后才展开为原来的椭圆。
function spinWeight(speed) {
  const t = clamp((speed - .075) / .085, 0, 1)
  return t * t * (3 - 2 * t)
}

function driveWeight(S) {
  const turning = !S.hand || (S.event?.type === 'gust' && S.event.active)
    ? 1 : clamp((S.hand.turn - .002) / .024, 0, 1)
  return spinWeight(S.speed) * turning
}

export function swingAxes(S, layout = S.layout) {
  const { hangLength, cx, toyWidth } = layout
  const { orbitX, orbitY, toyWidth: orbitWidth } = orbitAxes(S, layout)
  const orbit = S.swing?.orbit ?? (S.reducedMotion ? driveWeight(S) : 0)
  // 向上翻过杆眼时仍受原轨道的透视压缩，给顶部计时器留出空间。
  const above = clamp(-(S.swing?.y ?? 0), 0, 1)
  const reach = S.hand ? Math.min(1, Math.hypot(S.hand.x / orbitX, S.hand.y / orbitY) * 4) : 0
  const room = (cx - toyWidth * .56 - Math.abs(S.hand?.x ?? 0)) / 1.04
  return {
    rx: Math.min(room, hangLength + (orbitX - hangLength) * orbit),
    ry: orbitY * (1 - .17 * reach * orbit) + (hangLength - orbitY) * (1 - orbit) * (1 - above),
    toyWidth: toyWidth + (orbitWidth - toyWidth) * orbit,
    orbit,
  }
}

function newSwing(S) {
  const { rx, ry } = swingAxes(S)
  const x = S.cicX / rx, y = S.cicY / ry
  return {
    x, y, vx: 0, vy: 0, angle: Math.atan2(y, x), rate: 0,
    radius: Math.hypot(x, y), lineLength: .90, pull: 0, orbit: driveWeight(S),
    bend: 0, bendSpeed: 0, bodyAngle: REST_ROTATION, bodyRate: 0,
    loose: null, airborne: false,
  }
}

// 以一个 60 Hz 步长和一根线长为单位。用直角坐标积分，松线时竹蝉可以
// 直接从杆眼上方落下，即使经过圆心也不需要最小半径或额外的支撑力。
function integrateSwing(m, S) {
  const { speed, direction, pinched } = S
  const dt = 1 / SUBSTEPS
  const drive = driveWeight(S)
  const target = Math.min(speed, .65) * direction
  const coupling = 1 - (1 - drive * .434) ** dt
  const drag = (1 - .045 * (1 - drive)) ** dt
  const length = pinched ? .70 : .90
  m.orbit += (drive - m.orbit) * (drive < m.orbit ? .085 : .18)

  // 铜环移动改变绳长和拉力方向，竹蝉本身保留在惯性坐标中。
  const before = rodPose(S)
  stepHand(S)
  const { rx, ry, toyWidth } = swingAxes(S)
  const relativeWidth = toyWidth / S.layout.hangLength
  const lateral = m.pull * Math.cos(m.angle - before.angle) - GRAVITY * Math.sin(before.angle)
  bendRod(m, S, 245 * lateral)
  const after = rodPose(S)
  const tipVX = (after.dx - before.dx) / rx
  const tipVY = (after.dy - before.dy) / ry
  let x = m.x - before.dx / rx, y = m.y - before.dy / ry
  let load = 0
  for (let i = 0; i < SUBSTEPS; i++) {
    const r = Math.hypot(x, y)
    const nx = r > 1e-6 ? x / r : 0
    const ny = r > 1e-6 ? y / r : 0
    const reel = clamp((length - m.lineLength) / dt, -.033, .025)
    m.lineLength += reel * dt
    const stretch = Math.max(0, r - m.lineLength)
    const radial = nx * (m.vx - tipVX) + ny * (m.vy - tipVY)
    const spring = stretch * (.58 + 124 * stretch * stretch)
    const pull = stretch > 0 ? Math.max(0, spring + .39 * (radial - reel)) : 0
    load += pull

    // 杆梢先牵动绳子。只在绷紧并且持续画圈时补足切向速度，
    // 松绳、按住不动或放开时都只剩惯性、重力与绳子的拉力。
    const tangent = nx * m.vy - ny * m.vx
    const impulse = pull > 0 ? (target * r - tangent) * coupling : 0
    const ax = -ny * impulse / dt - nx * pull
    const ay = nx * impulse / dt + GRAVITY - ny * pull
    m.vx = m.vx * drag + ax * dt
    m.vy = m.vy * drag + ay * dt
    stepBalance(m, relativeWidth, GRAVITY, ax, ay, dt)
    x += (m.vx - tipVX) * dt
    y += (m.vy - tipVY) * dt
    m.radius = Math.hypot(x, y)
    if (m.radius > 1.04) {
      const ux = x / m.radius, uy = y / m.radius
      const outward = Math.max(0, ux * (m.vx - tipVX) + uy * (m.vy - tipVY))
      m.vx -= ux * outward
      m.vy -= uy * outward
      m.radius = 1.04
      x = ux * m.radius
      y = uy * m.radius
    }
  }
  m.x = x + after.dx / rx
  m.y = y + after.dy / ry
  m.angle = Math.atan2(y, x)
  m.rate = (x * m.vy - y * m.vx) / Math.max(.09, m.radius * m.radius)
  m.pull = load / SUBSTEPS
}

function bendRod(m, S, pull) {
  const limit = Math.min(23, S.layout.orbitX * .09)
  const target = limit * Math.tanh(pull / limit)
  m.bendSpeed = (m.bendSpeed + (target - m.bend) * .24) * .69
  m.bend = clamp(m.bend + m.bendSpeed, -limit, limit)
}

function stepLooseEnd(m, S) {
  if (!m.loose) {
    const factor = .075 / Math.max(.075, Math.hypot(m.vx, m.vy))
    m.loose = {
      x: 0, y: 0, vx: m.vx * factor, vy: m.vy * factor,
      rotation: m.bodyAngle, spin: m.bodyRate,
    }
  }
  const p = m.loose
  p.vx *= .952
  p.vy = p.vy * .975 + GRAVITY
  p.x += p.vx
  p.y += p.vy
  p.spin *= .981
  p.rotation += p.spin
  bendRod(m, S, 0)
}

export function stepSwing(S) {
  if (!S.flight && !S.broken) {
    const target = S.vertical ? 1 : 0
    S.orbitTilt += clamp(target - S.orbitTilt, -1 / 16, 1 / 16)
  }
  if (S.reducedMotion) S.swing = null
  else S.swing ??= newSwing(S)
  const m = S.swing
  if (!m || S.broken || S.flight) stepHand(S)
  if (S.broken) {
    if (m) stepLooseEnd(m, S)
    return
  }
  if (S.flight) {
    if (m) {
      m.airborne = true
      bendRod(m, S, S.caughtAt ? 5 * Math.cos(S.angle) : 0)
    }
    return
  }

  if (m) {
    if (m.airborne || m.loose) {
      // 接回或重新系好时，先沿绳子回缩，再自然下摆。
      m.x = Math.cos(S.angle)
      m.y = Math.sin(S.angle)
      m.vx = -.036 * m.x
      m.vy = -.036 * m.y
      m.radius = m.lineLength = m.orbit = 1
      m.airborne = false
      m.loose = null
      m.bodyAngle = m.bodyRate = 0
    }
    integrateSwing(m, S)
  }
  const { rx, ry, orbit } = swingAxes(S)
  const angle = S.angle - S.speed * S.direction * .65
  // 减少动态效果时直接过渡到垂挂姿态，省略来回摆动。
  const { dx, dy } = rodPose(S)
  const x = m ? rx * m.x : dx + rx * Math.cos(angle) * orbit
  const y = m ? ry * m.y : dy + ry * (Math.sin(angle) * orbit + (S.pinched ? .71 : .91) * (1 - orbit))
  S.cicVX = x - S.cicX
  S.cicVY = y - S.cicY
  S.cicX = x
  S.cicY = y
}
