export const tau = Math.PI * 2
export const lerp = (a, b, p) => a + (b - a) * p

export function wash(c, x, y, u, v, ...colors) {
  const g = c.createLinearGradient(x, y, u, v)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

export function fill(c, color, outline, width = 1.3) {
  c.fillStyle = color
  c.fill()
  if (outline) stroke(c, outline, width)
}

export function stroke(c, color, width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

export function oval(c, x, y, rx, ry, color, tilt = 0, outline) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, tilt, 0, tau)
  fill(c, color, outline)
}

export function line(c, color, width, x, y, ...points) {
  c.beginPath()
  c.moveTo(x, y)
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  stroke(c, color, width)
}

export function eye(c, x, y, r) {
  oval(c, x, y, r, r, '#1c202a')
  oval(c, x + r * .3, y - r * .35, r * .37, r * .37, '#ffffea')
}

// 水花只出现于撞击前段，余下时间留两圈逐渐散开的细波。
export function splash(c, x, y, age, size) {
  if (age < 0 || age > 1.6) return
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.globalAlpha *= 1 - age / 1.6
  for (const delay of [0, .24]) {
    const r = 5 + 68 * (age - delay)
    if (r < 4) continue
    c.beginPath()
    c.ellipse(0, 0, r, r * .16, 0, 0, tau)
    stroke(c, '#fffada', 1.8)
  }
  for (let i = 0; i < 8; i++) {
    const u = age / (.27 + (i * 7 % 5) * .067)
    if (u >= 1) continue
    const side = i % 2 ? 1 : -1
    const x = side * (5 + (14 + 7 * i) * u)
    oval(c, x, -u * (1 - u) * (112 + 33 * Math.sin(i)), 1.8, 3.4, '#e3ffff', side * (.7 - u))
  }
  c.restore()
}
