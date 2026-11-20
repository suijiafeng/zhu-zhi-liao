import { shadowPose } from '../environment/shadowCat.js'
import { drawShadowHunter } from './cat.js'
import { fill, line, oval, wash } from './ink.js'

function whiteWall(c, night, ground) {
  const edge = '#423c42'
  const stone = night ? '#44455a' : '#696160'
  const plaster = night ? ['#ffdb89', '#d1a577', '#65556c'] : ['#ffe9bc', '#fff6cf', '#e0b994']
  // 廊下两道斜撑接回近岸，给原来码头上的猫留出位置。
  for (const [rim, w] of [[edge, 15], ['#84442b', 11], ['#ad6336', 5]]) {
    line(c, rim, w, 11, 8, 11, ground)
    line(c, rim, w, 10, 63, 90, 10)
    line(c, rim, w, 0, 17, 131, 17)
  }
  line(c, '#ffce81', 1, 7, 20, 7, ground)
  line(c, '#392333', 3, 17, 22, 117, 22)
  for (const x of [23, 47, 71, 95, 119]) {
    line(c, '#502f29', 6, x - 7, 14, x + 6, 23)
    oval(c, x + 6, 23, 4.2, 3.6, '#bd793e', 0, edge)
  }
  c.fillStyle = wash(c, 120, 0, 20, -91, ...plaster)
  c.fillRect(0, -92, 146, 94)
  c.fillStyle = '#94563239'
  c.fillRect(0, -92, 146, 14)
  line(c, edge, 3.5, 0, -103, 145, -103, 155, -107)
  for (let j = 0; j < 15; j++) {
    line(c, stone, 9, j * 10, -100, j * 10 + 5, -94)
    line(c, '#a49588', 1.3, j * 10, -101, j * 10 + 4, -94)
  }
  for (let i = 0; i < 8; i++) {
    const x = 19 * i
    line(c, edge, 8, x, -94, x + 17, -94)
    oval(c, x, -94, 6, 5, stone, 0, edge)
    line(c, '#efd699', 1.3, x - 3, -96, x + 2, -97)
  }
  line(c, edge, 4, 146, -92, 146, 0)
  line(c, '#a56838', 2, 144, -88, 144, -8)
  for (let i = 0; i < 5; i++) {
    const x = i * 30
    c.fillStyle = stone
    c.fillRect(x, -6, 29, 20)
    line(c, edge, 1, x, -6, x, 13)
    line(c, '#ffdfa4', 1.5, x, -5, x + 27, -5)
  }
  line(c, edge, 3, 0, 14, 150, 14)
  line(c, '#bf9e73', 3, 0, 1, 151, 1)
  // 斜伸进墙面的柳影。
  line(c, '#52462f50', 1.7, 0, -81, 28, -68, 51, -67)
  for (let i = 0; i < 5; i++) {
    oval(c, 5 + 10 * i, -58 + 3 * Math.sin(i), 2.6, 13, '#52462f40', -.4)
  }
  // 一盏檐灯把夜里的蝉影也照在墙上。
  line(c, edge, 1.6, 135, -95, 135, -81)
  oval(c, 135, -74, 7.5, 10, night ? '#ffbd4d' : '#ed6429', 0, '#a8371f')
  oval(c, 134, -74, 3, 9, night ? '#fff6ab' : '#ff9751')
  for (const y of [-84, -64]) line(c, edge, 2.5, 131, y, 139, y)
  line(c, '#cd4a1e', 2.5, 135, -63, 135, -56)
}

function silhouette(c, pose) {
  c.save()
  c.translate(pose.shadowX, pose.shadowY)
  c.rotate(-.32 + (pose.shadowX - 102) * .018)
  c.globalAlpha *= .73 * pose.shadowAlpha
  const ink = '#352839'
  line(c, ink, 1, 1, -1, (102 - pose.shadowX) * .64, -37 - pose.shadowY)
  c.beginPath()
  c.moveTo(7, -2)
  c.bezierCurveTo(-1, -15, -17, -11, -8, -3)
  c.lineTo(-12, -3)
  c.lineTo(-12, 3)
  c.bezierCurveTo(-21, 8, -3, 13, 7, 2)
  fill(c, ink)
  c.fillStyle = ink
  c.fillRect(-7, -4.5, 15, 9)
  oval(c, 8, 0, 3.5, 5.4, ink)
  c.restore()
}

export function drawShadowWall(c, game) {
  const pose = shadowPose(game.reactions.chase, game.reducedMotion)
  if (!pose) return
  const { w, h } = game.layout
  const scale = Math.min(w * .32 / 153, h / 535)
  c.save()
  c.translate(0, h * .71)
  c.scale(scale, scale)
  c.globalAlpha *= pose.alpha
  c.lineJoin = c.lineCap = 'round'
  whiteWall(c, game.environment.night, h * .3 / scale)
  if (!pose.onPaws) silhouette(c, pose)
  drawShadowHunter(c, pose, game.environment.night)
  if (pose.onPaws) silhouette(c, pose)
  c.restore()
}
