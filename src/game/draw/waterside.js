// 坐标沿用两张水乡原画的画幅，昼夜版的码头和远景位置相同。
const wide = {
  birds: [[1233, 343], [1278, 321], [1323, 305], [1369, 266]],
  tail: [383, 802], ear: [346, 709], water: [1060, 783], lotus: [1310, 804],
}
const tall = {
  birds: [[691, 698], [734, 677], [777, 660], [816, 622]],
  tail: [136, 1574], ear: [89, 1463], water: [520, 1340], lotus: [705, 1480],
}

// 天空有纵向明暗变化。取燕子上下两侧的天空渐变衔接，边缘淡入原画。
// 每次切换原画只生成一次小块衬底，动画不需要逐帧读取图片。
export function skyBehindFlock(img) {
  const scene = img.naturalHeight > img.naturalWidth ? tall : wide
  const tile = document.createElement('canvas')
  tile.width = 48 * scene.birds.length
  tile.height = 40
  const ctx = tile.getContext('2d')
  if (!ctx) return null
  for (const [x, y] of scene.birds) {
    ctx.drawImage(img, x - 24, y - 19, 48, 2, 0, 0, 48, 40)
    for (let row = 0; row < 40; row++) {
      ctx.globalAlpha = row / 39
      ctx.drawImage(img, x - 24, y + 17, 48, 2, 0, row, 48, 1)
    }
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, 48, 40)
    ctx.clip()
    ctx.scale(1.2, 1)
    const fade = ctx.createRadialGradient(20, 20, 14, 20, 20, 20)
    fade.addColorStop(0, '#000')
    fade.addColorStop(1, '#0000')
    ctx.fillStyle = fade
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillRect(0, 0, 40, 40)
    ctx.restore()
    ctx.translate(48, 0)
  }
  return tile
}

function swallow(ctx, wing, night) {
  const ink = night ? '#13213b' : '#263f50'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = night ? '#e0c598' : '#ebfff3'
  ctx.lineWidth = .8
  ctx.fillStyle = ink
  // 远翼略晚收拢，翼尖比翼根多弯一段。
  for (const side of [-1, 1]) {
    const lift = wing * (side === 1 ? 19 : 13) - 3
    const reach = side === 1 ? 19 : 10
    ctx.beginPath()
    ctx.moveTo(-7, 0)
    ctx.quadraticCurveTo(-5, lift * .9, reach, lift)
    ctx.quadraticCurveTo(6, lift * .72, 3, 2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(-17, 1)
  ctx.quadraticCurveTo(-11, -6, -3, -2)
  ctx.quadraticCurveTo(5, 1, 21, -5)
  ctx.lineTo(9, 2)
  ctx.lineTo(21, 8)
  ctx.quadraticCurveTo(3, 5, -5, 4)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#f9edd1'
  ctx.beginPath()
  ctx.ellipse(-3, 2, 7, 2, .22, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#d56b39'
  ctx.fillRect(-12, .5, 3, 2.2)
}

function swallows(ctx, w, h, t, night) {
  const portrait = h > w
  const journey = (t / 18 + .23) % 1
  for (let i = 0; i < 4; i++) {
    const p = journey * 1.55 - i * (portrait ? .052 : .035)
    if (p < 0 || p > 1) continue
    const phase = t * 16 + i * 2
    const flap = Math.max(0, Math.sin(t * 2.6 - i * .7))
    const scale = .62 + .14 * i
    const x = w * (1.03 - 1.06 * p)
    const y = h * (portrait ? .365 : .32) + 40 * Math.sin(p * 6.3) - i * 20 + Math.sin(phase) * 2
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-.19 * Math.cos(p * 6.3))
    ctx.scale(scale, scale)
    ctx.globalAlpha = Math.min(1, p * 7, (1 - p) * 7)
    swallow(ctx, -.57 + flap * .97 * Math.cos(phase), night)
    ctx.restore()
  }
}

function dockCat(ctx, scene, t, alert) {
  const flick = Math.max(0, Math.sin(1.7 * t)) ** 4
  const lift = 4 + 17 * flick + alert * 12
  const length = 18 + 4 * Math.cos(t * 2.3)
  ctx.save()
  ctx.translate(...scene.tail)
  ctx.scale(scene === tall ? 1.22 : 1, scene === tall ? 1.22 : 1)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-6, 1)
  ctx.bezierCurveTo(8, 1, length + 4, -lift * .38, length - 6 * flick, -lift)
  ctx.strokeStyle = '#884215'
  ctx.lineWidth = 13
  ctx.stroke()
  const fur = ctx.createLinearGradient(0, 6, 4, -lift)
  fur.addColorStop(0, '#b05a1c')
  fur.addColorStop(.32, '#f3a746')
  fur.addColorStop(.58, '#ffdb8a')
  fur.addColorStop(.75, '#fff3ce')
  fur.addColorStop(1, '#fffbdb')
  ctx.strokeStyle = fur
  ctx.lineWidth = 11
  ctx.stroke()
  ctx.restore()

  const twitch = Math.max(0, Math.sin(t * 2.4 + 1)) ** 14
  ctx.save()
  ctx.translate(...scene.ear)
  ctx.rotate(-.49 * twitch - alert * .19)
  ctx.beginPath()
  ctx.moveTo(-2, 5)
  ctx.lineTo(-7, -11)
  ctx.quadraticCurveTo(-1, -11, 8, -5)
  ctx.fillStyle = '#dd762c'
  ctx.fill()
  ctx.lineWidth = 1.6
  ctx.strokeStyle = '#fff4bf'
  ctx.stroke()
  ctx.restore()
}

function pond(ctx, scene, t, night) {
  ctx.save()
  ctx.translate(...scene.water)
  ctx.lineWidth = 1.7
  ctx.strokeStyle = night ? '#ffe4a4' : '#ffffe5'
  for (let i = 0; i < 18; i++) {
    const phase = t * 1.65 + i * 19
    const x = Math.sin(i * 91) * 172 + 9 * Math.cos(phase)
    const y = Math.sin(i * 13) * (scene === wide ? 34 : 86)
    ctx.globalAlpha = .42 * (.5 + .5 * Math.sin(phase))
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 8 + i % 6 * 2, y + .5)
    ctx.stroke()
  }
  ctx.restore()

  // 荷叶旁偶尔有鱼打水，两道波纹前后散开。
  ctx.save()
  ctx.translate(...scene.lotus)
  ctx.strokeStyle = night ? '#96d8ee' : '#f5ffdc'
  ctx.lineWidth = 1.6
  const age = (t + 1) % 6
  for (const delay of [0, .38]) {
    const p = (age - delay) / 2.8
    if (p <= 0 || p >= 1) continue
    ctx.globalAlpha = .84 * (1 - p)
    ctx.beginPath()
    ctx.ellipse(0, 0, 4 + 64 * p, 1 + 11 * p, -.038, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

export function drawWaterside(ctx, sky, t, night, alert) {
  const { width, height } = ctx.canvas
  const scene = height > width ? tall : wide
  ctx.clearRect(0, 0, width, height)
  if (sky) {
    scene.birds.forEach(([x, y], i) => ctx.drawImage(sky, 48 * i, 0, 48, 40, x - 24, y - 20, 48, 40))
    swallows(ctx, width, height, t, night)
  }
  dockCat(ctx, scene, t, alert)
  pond(ctx, scene, t, night)
}
