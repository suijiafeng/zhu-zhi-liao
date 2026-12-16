import { GRIP, GRIP_ANGLE } from '../grip.js'
import { oval, stroke } from './ink.js'

// 顺着原画里的虎口、指节和腕骨落笔。阴线下留一道窄窄的亮边。
const folds = [
  [462, 854, 479, 850, 489, 867], [459, 859, 475, 856, 484, 869],
  [418, 925, 449, 917, 461, 900], [424, 933, 449, 926, 460, 914],
  [555, 843, 569, 847, 571, 861], [549, 851, 565, 854, 566, 864],
  [529, 915, 540, 921, 542, 937], [535, 911, 546, 920, 546, 930],
  [514, 970, 524, 976, 525, 989], [519, 966, 532, 975, 531, 986],
  [499, 1021, 506, 1026, 507, 1040],
  [354, 1013, 372, 978, 404, 954], [366, 1038, 396, 1051, 430, 1031],
  [334, 1035, 362, 1066, 393, 1066], [324, 1041, 350, 1071, 379, 1074],
  [258, 1124, 297, 1111, 317, 1073],
]

function wristCord(c) {
  c.beginPath()
  c.moveTo(264, 1076)
  c.quadraticCurveTo(324, 1084, 360, 1176)
  stroke(c, '#6d2914', 14)
  stroke(c, '#cb3923', 10)
  c.setLineDash([4, 5])
  stroke(c, '#ff9863', 4)
  c.setLineDash([])
  oval(c, 318, 1110, 12, 14, '#bb6b1e', -.6, '#7a421b', 2)
  oval(c, 316, 1107, 10, 11, '#ffcc62')
  oval(c, 314, 1103, 5, 3, '#fff4b2', .4)
}

function drawAge(c, { grown, old, bracelet }) {
  c.save()
  const opacity = c.globalAlpha
  c.globalCompositeOperation = 'source-atop'
  c.lineCap = 'round'
  // 布袖由浅青变成深靛，止于米色的滚边。
  c.beginPath()
  c.moveTo(-340, 1160)
  c.lineTo(182, 1146)
  c.bezierCurveTo(237, 1153, 319, 1223, 289, 1323)
  c.lineTo(331, 1536)
  c.lineTo(145, 1880)
  c.lineTo(-340, 1880)
  c.fillStyle = old ? `rgba(32,58,86,${old * .48})` : `rgba(96,192,178,${(1 - grown) * .32})`
  c.fill()
  if (bracelet) {
    c.globalAlpha = opacity * bracelet
    wristCord(c)
  }
  if (old) {
    const shade = c.createRadialGradient(442, 965, 46, 442, 965, 225)
    shade.addColorStop(0, '#994218')
    shade.addColorStop(1, '#99421800')
    c.globalAlpha = opacity * old * .18
    c.fillStyle = shade
    c.fillRect(220, 810, 380, 380)
    c.globalAlpha = opacity * old
    for (const [x, y, mx, my, ex, ey] of folds) {
      c.beginPath()
      c.moveTo(x, y + 3)
      c.quadraticCurveTo(mx, my + 3, ex, ey + 3)
      stroke(c, '#fff2bf60', 1.8)
      const crease = c.createLinearGradient(x, y, ex, ey)
      crease.addColorStop(0, '#8d432800')
      crease.addColorStop(.47, '#8d432886')
      crease.addColorStop(1, '#8d432800')
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(mx, my, ex, ey)
      stroke(c, crease, 2.5)
    }
    for (const [x, y, r] of [[405, 976, 4], [393, 983, 2], [441, 960, 3], [351, 1090, 4], [302, 1092, 2]]) {
      oval(c, x, y, r, r * .82, '#97411c61')
    }
  }
  c.restore()
}

function atGrip(c) {
  c.translate(GRIP.x, GRIP.y)
  c.rotate(GRIP_ANGLE)
}

export function drawGripArt(c, image, owner, extendSleeve = owner?.bracelet) {
  c.rotate(-GRIP_ANGLE)
  c.translate(-GRIP.x, -GRIP.y)
  if (extendSleeve) {
    // 菜单左移、交接和抬腕时，原画左边、底边都会露出。沿同一条斜褶接到画外。
    const slope = .72
    c.save()
    c.transform(1, -1 / slope, 0, 1, 0, 0)
    c.drawImage(image, 0, 1294, 3, 242, -310, 1294, 311, 242)
    c.restore()
    c.save()
    c.translate(0, 1535)
    c.transform(1, 0, -slope, 1, 0, 0)
    c.drawImage(image, 0, 1532, 264, 4, -1, 0, 265, 310)
    c.restore()
  }
  c.drawImage(image, 0, 0)
  if (owner) drawAge(c, owner)
}

function shaft(c, image, width, end) {
  c.save()
  c.beginPath()
  c.rect(-45, -970, 90, 970 + Math.min(-155, end) + 2)
  c.clip()
  c.scale(width, 1)
  drawGripArt(c, image)
  c.restore()
  // 两人同握时，竿梢仍在原处。把拇指以上的一小段直竹留给孩子。
  if (end <= -155) return
  c.save()
  c.beginPath()
  c.rect(-32, -155, 64, end + 157)
  c.clip()
  c.translate(0, -155)
  c.scale(width, (end + 160) / 40)
  c.translate(0, 196)
  drawGripArt(c, image)
  c.restore()
}

function grip(c, image, owner, reach, alpha = 1, joined = 0) {
  if (!alpha) return
  c.save()
  c.globalAlpha = alpha
  // 原画的竹柄在掌心以下略弯。两手交叠时，把下方拇指贴到这条弧线上。
  c.translate(13 * joined, reach)
  c.scale(owner.size, owner.size)
  c.beginPath()
  c.rect(-850, -205 + 47 * joined, 1200, 1250)
  c.clip()
  drawGripArt(c, image, owner)
  c.restore()
}

// 孩子靠前握竹竿，长大后手慢慢移到柄端。线头一直固定在竿梢。
export function paintGrip(c, image, owner, narrow) {
  const reach = narrow ? -98 * (1 - owner.grown) : 0
  c.save()
  atGrip(c)
  if (owner.handover) {
    const { elder, child, offer, take, release, settle } = owner.handover
    const below = 100 * offer + 87 * release
    const above = -175 + (narrow ? 77 : 175) * settle
    const width = elder.size + (child.size - elder.size) * take
    shaft(c, image, width, take < 1 ? below - 205 * elder.size : above - 205 * child.size)
    grip(c, image, child, above, take)
    grip(c, image, elder, below, 1 - release, take)
  } else {
    shaft(c, image, owner.size, reach - 205 * owner.size)
    grip(c, image, owner, reach)
  }
  c.restore()
}
