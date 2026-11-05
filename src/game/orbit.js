import { SPIN_GAIN } from './constants.js'

const QUARTER = Math.PI / 2
const REVERSE_ARC = .9

// 按转角分段，只保留最近一圈的边界。用指针轨迹自身的宽高，
// 这样画圈偏离杆梢、在两端停留或换用高采样率触屏都不会反复切换。
function measureOrbit(S, stroke, point, turn) {
  const x = point.distance * Math.cos(point.angle)
  const y = point.distance * Math.sin(point.angle)
  const box = stroke.box ??= { left: x, right: x, top: y, bottom: y }
  box.left = Math.min(box.left, x)
  box.right = Math.max(box.right, x)
  box.top = Math.min(box.top, y)
  box.bottom = Math.max(box.bottom, y)
  stroke.arc += turn
  if (stroke.arc < QUARTER) return

  const parts = stroke.parts
  parts.push(box)
  if (parts.length > 4) parts.shift()
  stroke.box = null
  stroke.arc %= QUARTER
  if (parts.length < 3) return

  const width = Math.max(...parts.map(p => p.right)) - Math.min(...parts.map(p => p.left))
  const height = Math.max(...parts.map(p => p.bottom)) - Math.min(...parts.map(p => p.top))
  // 第一圈尚缺一段时，只认明显的长椭圆。接近正圆就延续之前的轨道。
  const aspect = parts.length < 4 ? 1.5 : 1.25
  if (height > width * aspect) S.vertical = true
  if (width > height * aspect) S.vertical = false
}

export function applyTurn(S, delta, point) {
  const direction = Math.sign(delta)
  const turn = Math.abs(delta)
  if (S.stroke?.direction !== direction) {
    S.stroke = { direction, travel: 0, samples: 0, arc: 0, parts: [] }
  }
  const stroke = S.stroke
  stroke.travel += turn
  stroke.samples++
  if (point) measureOrbit(S, stroke, point, turn)

  // 起甩即跟手。转起来后，短暂回拖保留惯性，连续反画才让绳子反向施力。
  if (S.speed < .035) S.direction = direction
  if (direction !== S.direction && stroke.samples > 1 && stroke.travel >= REVERSE_ARC) {
    S.direction = direction
    S.speed *= .76
  }
  S.speed += turn * SPIN_GAIN
}

// 竖圈用可悬垂的空间定长轴，横屏也给计时器和底部仪表留出位置。
export function orbitAxes(S, layout = S.layout) {
  const { orbitX, orbitY, hangLength, cy, toyWidth } = layout
  const t = S.orbitTilt
  const verticalY = Math.min(hangLength, (cy - 100) * .69)
  return {
    orbitX: orbitX + (verticalY * .56 - orbitX) * t,
    orbitY: orbitY + (verticalY - orbitY) * t,
    toyWidth: toyWidth + (Math.min(toyWidth, verticalY) - toyWidth) * t,
  }
}
