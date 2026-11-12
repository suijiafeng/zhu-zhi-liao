import { branchPainter } from './foliage.js'

// 只在生成河岸缓存时画一次。各季沿用同一套骨架和枝梢位置。
export function drawPeachTree(c, { x, y, size }, style, random) {
  const { stage, night, blossom, foliage, snow } = style
  const colors = blossom || foliage
  const bark = night ? '#251e31' : '#542f27'
  const rim = night ? '#795968' : '#b57249'
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.lineCap = 'round'

  const bough = branchPainter(c, bark, rim)
  // 花簇背光面偏深，受光一侧点入浅瓣，枝梢留些缝隙。
  function cluster(x, y, r) {
    if (snow || stage === 'bare' || stage === 'buds' || stage === 'sparse') return
    for (let i = 0; i < 12; i++) {
      const angle = i * 2.4
      const dx = x + Math.cos(angle) * r * (.3 + .66 * random())
      const dy = y + Math.sin(angle) * r * (.24 + .38 * random())
      const radius = r * (.23 + random() * .32)
      c.fillStyle = colors[dy < y ? 1 : 0]
      c.beginPath()
      c.ellipse(dx, dy, radius, radius * .74, angle, 0, Math.PI * 2)
      c.fill()
      for (let j = 0; j < 21; j++) {
        const a = j * 2.4
        const reach = Math.sqrt(random()) * radius
        const px = dx + Math.cos(a) * reach
        const py = dy - radius * .42 + Math.sin(a) * reach * .8
        const k = 1.4 + random() * 2.8
        const tone = (py < dy - radius * .45 ? 2 : 1) + (j % 4 === 0 ? 2 : j % 2)
        c.fillStyle = colors[tone]
        c.beginPath()
        c.ellipse(px, py, k, k * (blossom ? .86 : .5), a, 0, Math.PI * 2)
        c.fill()
      }
    }
  }

  bough(0, -1, 17, -28, -6, -60, 26)
  bough(-6, -60, -32, -99, -12, -139, 17)
  bough(-6, -60, 33, -66, 52, -108, 13)
  bough(-19, -87, -79, -83, -96, -117, 11)
  const sprays = [
    [-12, -139, -37, -203, 33], [-12, -139, 23, -181, 36],
    [52, -108, 88, -163, 29], [52, -108, 119, -111, 25],
    [-96, -117, -123, -138, 23], [-96, -117, -73, -169, 31],
    [-12, -139, -41, -132, 27], [52, -108, 41, -140, 28],
    [-96, -117, -103, -90, 18], [52, -108, 78, -87, 19],
  ]
  sprays.forEach(([bx, by, tx, ty, r], i) => {
    const tilt = Math.sin(i * 5 + 1)
    bough(bx, by, (bx + tx) / 2 + tilt * 12, by - 9, tx, ty, 6)
    for (let j = 0; j < 3; j++) {
      const angle = (j - 1) * .87 + tilt * .54 + Math.cos(i * 3 + j) * .26
      const length = 22 + 11 * Math.sin(i * 4 + j * 8)
      const dx = tx + length * Math.sin(angle), dy = ty - length * Math.cos(angle)
      bough(tx, ty, tx + tilt * 7, ty - length * .38, dx, dy, 2.6)
      // 早春的花苞、深秋仅剩的几片叶子，都长在同一批枝梢上。
      if (stage === 'buds') {
        c.fillStyle = foliage[3]
        c.beginPath()
        c.ellipse(dx + 3, dy, 6, 2.4, angle - .62, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = night ? '#da8197' : '#f58b98'
        c.beginPath()
        c.ellipse(dx, dy - 3, 3.8, 5.3, angle, 0, Math.PI * 2)
        c.fill()
      } else if (stage === 'sparse' && (i + j) % 3 !== 0) {
        c.fillStyle = foliage[2 + j]
        c.beginPath()
        c.ellipse(dx, dy + 3, 4.3, 10, angle, 0, Math.PI * 2)
        c.fill()
      } else if (snow && j === 0) {
        c.beginPath()
        c.moveTo(tx - 1, ty - 1)
        c.quadraticCurveTo(tx + tilt * 7, ty - length * .38 - 2, dx, dy)
        c.strokeStyle = snow
        c.lineWidth = 2
        c.stroke()
      }
    }
    cluster(tx, ty - 8, r)
  })
  // 树根藏在石岸的草丛和积雪里。
  for (let i = 0; i < 20; i++) {
    const u = (i * .619 % 1) * 60 - 30
    c.fillStyle = snow || foliage[i % 3]
    c.beginPath()
    c.ellipse(u, -1.6, 7, 2 + 4 * Math.cos(i * 3.7) ** 2, -.24 * Math.sin(i), 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}
