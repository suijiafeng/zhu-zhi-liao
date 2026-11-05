// 同一片叶子的向阳面、背光面和中脉。阵风先推开叶柄，再掀起叶尖。
const sunLeaves = [
  ['#163f2e', '#366326', '#9fb64d'],
  ['#15532e', '#518620', '#bdd34e'],
  ['#3f751c', '#8cb62b', '#f7e979'],
  ['#88a61f', '#d3d937', '#fff7a9'],
]
const moonLeaves = [
  ['#061b26', '#0d342d', '#5f8e62'],
  ['#0a292f', '#125041', '#689d72'],
  ['#0b4546', '#2e7363', '#add286'],
  ['#436c42', '#849448', '#f5c563'],
]

function blade(ctx, length, breadth, tip, shades) {
  const mid = tip * .37 - length * .15
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(length * .39, mid - breadth, length, tip)
  ctx.quadraticCurveTo(length * .51, mid + breadth, 0, 0)
  ctx.fillStyle = shades[0]
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(length * .39, mid - breadth, length, tip)
  ctx.quadraticCurveTo(length * .48, mid, 0, 0)
  ctx.fillStyle = shades[1]
  ctx.fill()
  ctx.strokeStyle = shades[2]
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(1, 0)
  ctx.quadraticCurveTo(length * .39, mid - 2, length * .89, tip * .8 - 2)
  ctx.stroke()
}

// 主枝从边缘伸向画面，叶簇的位置和方向都由主枝同一条曲线给出。
function branch(ctx, x, y, dx, dy, bow, t, breeze, index, palette) {
  const flex = breeze * 22 + Math.sin(1.7 * t + index) * 6
  const bend = bow + flex * .17
  const reach = dx + flex * .27
  const rise = dy + flex
  ctx.save()
  ctx.translate(x, y)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(reach / 2, rise / 2 + bend, reach, rise)
  ctx.strokeStyle = palette[0][0]
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.strokeStyle = palette[2][1]
  ctx.lineWidth = 1.4
  ctx.stroke()
  const clusters = Math.max(3, Math.round(Math.hypot(dx, dy) / 88))
  for (let i = clusters; i > 0; i--) {
    const u = i / clusters
    const phase = i * 8.1 + index * 5.2
    ctx.save()
    ctx.translate(u * reach, u * rise + 2 * u * (1 - u) * bend)
    ctx.rotate(Math.atan2(rise + 2 * bend * (1 - 2 * u), reach) - breeze * .19)
    for (let j = -2; j <= 2; j++) {
      const p = phase + j * 2.7
      const flutter = Math.sin(t * 3.4 + p) * .11 + .08 * Math.cos(t * 4.7 + p)
      const size = 82 + 24 * Math.cos(p * 5) + 9 * Math.sin(phase)
      const shade = Math.round(1.36 + .97 * Math.sin(p) + .86 * (u - .5) - index * .09)
      ctx.save()
      ctx.rotate(.28 + j * .45 + Math.sin(p) * .27 + flutter * .63)
      blade(ctx, size, size * (.17 + .035 * Math.sin(p + t * 2)),
        size * (.18 + .12 * Math.sin(phase) + flutter), palette[Math.max(0, shade)])
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.restore()
}

function culm(ctx, palette, x, y, tilt, r) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  const bark = ctx.createLinearGradient(-r, 0, r, 0)
  bark.addColorStop(0, palette[0][0])
  bark.addColorStop(.5, palette[1][0])
  bark.addColorStop(.82, palette[1][1])
  bark.addColorStop(.91, palette[0][2])
  bark.addColorStop(1, palette[0][1])
  for (let j = 0; j < 5; j++) {
    ctx.fillStyle = bark
    ctx.fillRect(-r, -109, r * 2, 110)
    ctx.fillStyle = palette[0][0]
    ctx.fillRect(-r - 2, -5, r * 2 + 4, 7)
    ctx.fillStyle = palette[2][2]
    ctx.fillRect(-r - 1, -5, r * 2 + 2, 2)
    ctx.translate(0, -108)
  }
  ctx.restore()
}

function lantern(ctx, x, drop, size, t, breeze, night) {
  ctx.save()
  ctx.translate(x, -5)
  const swing = -.15 * breeze + Math.sin(t * 1.96 + drop) * .038
  ctx.rotate(swing)
  ctx.fillStyle = '#542c21'
  ctx.fillRect(-1.7, 0, 3.4, drop)
  ctx.translate(0, drop)
  ctx.scale(size, size)
  if (night) {
    const halo = ctx.createRadialGradient(0, 0, 18, 0, 0, 143)
    halo.addColorStop(0, '#ffd55bcd')
    halo.addColorStop(.4, '#ff8e2859')
    halo.addColorStop(1, '#ff932600')
    ctx.fillStyle = halo
    ctx.fillRect(-143, -143, 286, 286)
  }
  const gold = ctx.createLinearGradient(-24, 0, 24, 0)
  gold.addColorStop(0, '#742917')
  gold.addColorStop(.25, '#cb7328')
  gold.addColorStop(.66, '#ffeb7f')
  gold.addColorStop(1, '#bc5b18')
  const paper = ctx.createRadialGradient(16, 5, 4, 0, -5, 63)
  paper.addColorStop(0, night ? '#ffed92' : '#ff944a')
  paper.addColorStop(.52, night ? '#ffa42e' : '#ef4327')
  paper.addColorStop(.88, night ? '#e94119' : '#bb2518')
  paper.addColorStop(1, '#761318')
  ctx.beginPath()
  ctx.ellipse(0, 0, 56, 52, 0, 0, 2 * Math.PI)
  ctx.fillStyle = paper
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#ffba56'
  ctx.stroke()
  for (let j = -2; j <= 2; j++) {
    ctx.beginPath()
    ctx.moveTo(8 * j, -50)
    ctx.bezierCurveTo(31 * j, -37, 31 * j, 37, 8 * j, 50)
    ctx.strokeStyle = '#97201894'
    ctx.lineWidth = 2.6
    ctx.stroke()
    ctx.strokeStyle = '#ffda718f'
    ctx.lineWidth = 1.4
    ctx.stroke()
  }
  for (const y of [-52, 54]) {
    ctx.fillStyle = gold
    ctx.fillRect(-20, y - 5, 40, 10)
    ctx.fillRect(-23, y - 4, 46, 3)
    ctx.fillStyle = '#531915'
    ctx.fillRect(-19, y, 38, 2)
  }
  ctx.strokeStyle = '#ffe17c'
  ctx.lineWidth = 2.2
  for (let j = -2; j <= 2; j++) {
    const dx = 14 * j, dy = 43 - Math.abs(j) * 3
    ctx.beginPath()
    ctx.moveTo(dx - 6, dy - 6)
    ctx.quadraticCurveTo(dx - 3, dy - 7, dx, dy)
    ctx.quadraticCurveTo(dx + 3, dy - 7, dx + 6, dy - 6)
    ctx.stroke()
    ctx.fillStyle = '#ffe17c'
    ctx.fillRect(dx - 1.6, dy - 11, 3.2, 4)
  }
  ctx.translate(0, 58)
  ctx.rotate(swing * 1.6 + .05 * Math.sin(2.8 * t))
  ctx.fillStyle = gold
  ctx.fillRect(-2, -1, 4, 22)
  ctx.beginPath()
  ctx.arc(0, 20, 6, 0, Math.PI * 2)
  ctx.fill()
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath()
    ctx.moveTo(i * .58, 25)
    const tip = 9 * breeze + 6 * Math.sin(3.2 * t + i * .13)
    ctx.quadraticCurveTo(i * .72, 56, i * 2.4 + tip, 81 + 4 * Math.cos(i))
    ctx.strokeStyle = ['#e39a21', '#ffe377', '#ba571c'][(i + 6) % 3]
    ctx.lineWidth = 2.7
    ctx.stroke()
  }
  ctx.restore()
}

export function drawCanopy(ctx, { w, h, night }, t, wind) {
  const palette = night ? moonLeaves : sunLeaves
  const scale = Math.min(1.15, w / 990, h / 960)
  const tall = h / w > 1.2
  for (const side of [1, -1]) {
    const left = side === 1
    const x = left ? 0 : w
    const breeze = side * wind(x + side * 120)
    const span = .37 * w / scale
    ctx.save()
    ctx.translate(x, 0)
    ctx.scale(side * scale, scale)
    branch(ctx, -23, 74, span * .66, -102, 36, t, breeze, 0, palette)
    branch(ctx, -15, -6, span * .84, 71, -44, t, breeze, 4, palette)
    branch(ctx, span * .34, -37, span * .64, 92, -4, t, side * wind(x + side * span * scale), 1, palette)
    branch(ctx, 36, -40, span * .47, left ? 207 : 184, -77, t, breeze, 2, palette)
    branch(ctx, -46, 9, 86, (left ? 250 : 201) + (tall ? 92 : 0), -12, t, breeze, 3, palette)
    culm(ctx, palette, -32, left ? 307 : 248, .53, 14)
    culm(ctx, palette, -41, left ? 385 : 306, .61, 7)
    if (left) lantern(ctx, 197, tall ? 309 : 247, .62, t, breeze, night)
    const drop = left ? (tall ? 146 : 106) : (tall ? 232 : 189)
    lantern(ctx, left ? 134 : 123, drop, left ? 1.03 : .94, t, breeze, night)
    ctx.restore()
  }
}

export function drawFallingLeaves(ctx, { w, h, shore, night }, t, wind) {
  const palette = night ? moonLeaves : sunLeaves
  for (let i = 0; i < 4; i++) {
    const elapsed = (t + i * 4.8) % (15 + i * 1.6)
    const afloat = elapsed - 7.5
    if (afloat > 4) continue
    const p = Math.min(1, elapsed / 7.5)
    const phase = elapsed * 2.17 + i * 17
    const x = w * [.39, .79, .32, .68][i]
    const y = shore + (h - shore) * (.24 + i * .12)
    const air = wind(x)
    ctx.save()
    if (afloat >= 0) {
      // 水圈留在落点，叶子继续漂流。
      const radius = 3 + 26 * afloat
      ctx.globalAlpha = .68 * Math.max(0, 1 - afloat * .45)
      ctx.strokeStyle = night ? '#bde9ff' : '#fffbd2'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.ellipse(x, y, radius, radius * .17, 0, 0, 2 * Math.PI)
      ctx.stroke()
      ctx.translate(x + 9 * afloat, y + Math.sin(afloat * 3) * 2)
      ctx.globalAlpha = Math.min(1, 4 - afloat)
      ctx.scale(.25, .12)
    } else {
      const sway = 46 * Math.sin(phase) + 32 * air - w * .13
      ctx.translate(x + sway * (1 - p), y * p + 9 * Math.sin(phase * 2) * (1 - p))
      ctx.rotate(.61 * Math.cos(phase) + .29)
      ctx.scale(.25, .23 * Math.cos(phase * 1.72))
    }
    ctx.translate(-45, -5)
    blade(ctx, 93, 34, 15, palette[3])
    ctx.restore()
  }
}
