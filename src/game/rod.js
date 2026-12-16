const REST_ANGLE = .35
export const HANDLE_TIE = { x: 8 * Math.sin(REST_ANGLE), y: -8 * Math.cos(REST_ANGLE) }

// 小圈近似一比一，大圈平滑压进可活动范围，避免手指拖到屏外时拉飞竹蝉。
// 按住不动时保留指向，只有松手后才回中。
export function stepHand(S) {
  const hand = S.hand
  if (!hand) return
  const { orbitX, orbitY, h, cy, hangLength, toyWidth } = S.layout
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

  // 同一个 60 Hz 步长内，手腕先转，前臂再跟上。松手后顺着原来的速度收势。
  const arm = hand.arm ??= { x: 0, y: 0, vx: 0, vy: 0 }
  if (S.reducedMotion) {
    arm.x = x
    arm.y = y
    arm.vx = arm.vy = 0
    return
  }
  const spring = point ? .21 : .085
  const damping = point ? .48 : .64
  arm.vx = damping * arm.vx + spring * (x - arm.x)
  arm.vy = damping * arm.vy + spring * (y - arm.y)
  arm.x += arm.vx
  arm.y += arm.vy
}

// 拉力相对静止握点计算，手腕的转动不反过来改变竹蝉轨迹。
export function rodPose(S) {
  const { w, h, cy } = S.layout
  const fromSide = w / h < 1.4
  const anchorX = fromSide ? .354 * w : .46 * h
  const baseY = (fromSide ? .698 : .885) * h - cy
  const gripScale = fromSide ? Math.min(w * .00075, .4) : h * .00074
  const bend = S.reducedMotion ? 0 : S.swing?.bend ?? 0
  const flex = .26 * bend
  const sway = bend * (1 - .84 * (S.hand?.hold ?? 0))
  const dx = (S.hand?.x ?? 0) + sway * Math.cos(REST_ANGLE)
  const dy = (S.hand?.y ?? 0) + sway * Math.sin(REST_ANGLE)
  const eye = { x: HANDLE_TIE.x + dx, y: HANDLE_TIE.y + dy }
  const x = eye.x - anchorX, y = baseY - eye.y
  const reach = Math.sqrt(x * x + y * y - flex * flex)
  const angle = Math.atan2(x, y) - Math.atan2(flex, reach)
  // 横屏从下方入画，给向左甩动的指尖和「掐线」之间留空。只移动绘制起点。
  const baseX = fromSide ? anchorX : .51 * h
  return { gripScale, baseX, baseY, angle, flex, eye, dx, dy, sway }
}

export function gripPose(S, size = 1) {
  const { gripScale, baseX, baseY, flex, eye, sway } = rodPose(S)
  const rest = Math.atan2(HANDLE_TIE.x - baseX, baseY - HANDLE_TIE.y)
  const sin = Math.sin(rest), cos = Math.cos(rest)
  // 转正、镜像后的原画里，腕绳中心相对掌心在 (94, 223)。
  const u = 94 * gripScale * size
  const v = 223 * gripScale * size
  const arm = S.hand?.arm
  const x = (arm?.x ?? 0) + .5 * sway * Math.cos(REST_ANGLE)
  const y = (arm?.y ?? 0) + .5 * sway * Math.sin(REST_ANGLE)
  // 顺着竹竿推送时前臂多走一些，横向甩动主要靠转腕。
  const along = .4 * (y * cos - x * sin)
  const wristX = baseX + u * cos - v * sin + .25 * x - along * sin
  const wristY = baseY + u * sin + v * cos + .25 * y + along * cos

  // 从腕骨到铜环解出转角，再沿同一根竹竿找回掌心。弯曲量也计入端点。
  const dx = eye.x - wristX, dy = wristY - eye.y
  const across = flex - u
  const reach = Math.sqrt(dx * dx + dy * dy - across * across)
  const angle = Math.atan2(dx, dy) - Math.atan2(across, reach)
  return {
    baseX: wristX - u * Math.cos(angle) + v * Math.sin(angle),
    baseY: wristY - u * Math.sin(angle) - v * Math.cos(angle),
    angle, turn: angle - rest, flex, gripScale,
    length: reach - v - 8, restLength: Math.hypot(baseX, baseY),
  }
}
