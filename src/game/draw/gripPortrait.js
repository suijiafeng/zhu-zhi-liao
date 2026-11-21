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

export function drawAge(c, { grown, old, bracelet }) {
  c.save()
  c.globalCompositeOperation = 'source-atop'
  c.lineCap = 'round'
  // 布袖由浅青变成深靛，止于米色的滚边。
  c.beginPath()
  c.moveTo(0, 1160)
  c.lineTo(182, 1146)
  c.bezierCurveTo(237, 1153, 319, 1223, 289, 1323)
  c.lineTo(331, 1536)
  c.lineTo(0, 1536)
  c.fillStyle = old ? `rgba(32,58,86,${old * .48})` : `rgba(96,192,178,${(1 - grown) * .32})`
  c.fill()
  if (bracelet) {
    c.globalAlpha = bracelet
    wristCord(c)
  }
  if (old) {
    const shade = c.createRadialGradient(442, 965, 46, 442, 965, 225)
    shade.addColorStop(0, '#994218')
    shade.addColorStop(1, '#99421800')
    c.globalAlpha = old * .18
    c.fillStyle = shade
    c.fillRect(220, 810, 380, 380)
    c.globalAlpha = old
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

function original(c, image, owner) {
  c.rotate(-GRIP_ANGLE)
  c.translate(-GRIP.x, -GRIP.y)
  c.drawImage(image, 0, 0)
  if (owner) drawAge(c, owner)
}

// 孩子靠前握竹竿，长大后手慢慢移到柄端。线头一直固定在竿梢。
export function paintGrip(c, image, owner, narrow) {
  const k = owner.size
  const reach = narrow ? -98 * (1 - owner.grown) : 0
  const cut = reach - 205 * k
  c.save()
  atGrip(c)
  c.save()
  c.beginPath()
  c.rect(-45, -970, 90, 970 + cut + 2)
  c.clip()
  c.scale(k, 1)
  original(c, image)
  c.restore()
  c.beginPath()
  c.rect(-850, cut, 1200, 1100)
  c.clip()
  c.translate(0, reach)
  c.scale(k, k)
  original(c, image, owner)
  c.restore()
}
