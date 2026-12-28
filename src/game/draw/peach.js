import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { line, oval } from './ink.js'
import { branchPainter } from './foliage.js'

// 只在生成河岸缓存时画一次。各季沿用同一套骨架和枝梢位置，跨百年呈现老树枯荣与旧桩新苗。
export function drawPeachTree(c, { x, y, size }, style, random) {
  const { stage, night, blossom, foliage, snow, peach } = style
  const colors = blossom || foliage
  const senile = peach?.senile ?? 0
  const growth = peach?.growth ?? 1
  const stump = peach?.stump ?? 0
  const prop = peach?.prop ?? 0
  const bark = mixColor(night ? '#251e31' : '#542f27', night ? '#312f3d' : '#6b6058', senile * .72)
  const rim = mixColor(night ? '#795968' : '#b57249', night ? '#82838c' : '#b5aa98', senile * .68)
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.lineCap = 'round'

  const bough = branchPainter(c, bark, rim)

  // 新一代桃苗刚抽出时，左侧仍留着上一代枯老的旧树桩与扶持小树的木棍。
  if (stump > .02) {
    c.save()
    c.globalAlpha *= stump
    const oldBark = night ? '#2d2d3a' : '#655c54'
    const oldRim = night ? '#7a7e8a' : '#b2a696'
    const oldBough = branchPainter(c, oldBark, oldRim)
    oldBough(-22, -1, -24, -18, -28, -36, 23)
    oval(c, -28, -36, 11.5, 4.5, mixColor('#d8b68c', '#6a656a', night ? 1 : 0), -.14, oldBark)
    oval(c, -28, -36, 7.5, 2.5, oldRim, -.14)
    line(c, oldRim, 2, -31, -6, -32, -22)
    line(c, oldBark, 2, -17, -4, -19, -24)
    c.restore()
  }
  if (prop > .02) {
    c.save()
    c.globalAlpha *= prop
    const stake = night ? '#59483e' : '#a97b4c'
    const rope = night ? '#9c8c78' : '#e4cf9c'
    line(c, stake, 4.2, 24, 0, 8, -74)
    line(c, rope, 2.4, 3, -52, 13, -55)
    line(c, rope, 2.4, 2, -48, 12, -51)
    c.restore()
  }

  // 幼苗期整体以树根为中心缩放生长，几年后长回成树体量。
  if (growth < .999) {
    c.save()
    const s = .34 + .66 * growth
    c.translate(10 * (1 - growth), 0)
    c.scale(s, s)
  }
  // 花簇背光面偏深，受光一侧点入浅瓣，枝梢留些缝隙；晚年树冠逐年疏朗。
  function cluster(x, y, r) {
    if (snow || stage === 'bare' || stage === 'buds' || stage === 'sparse') return
    const scaled = r * (1 - .42 * senile)
    const count = Math.max(4, Math.round(12 * (1 - .48 * senile)))
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4
      const dx = x + Math.cos(angle) * scaled * (.3 + .66 * random())
      const dy = y + Math.sin(angle) * scaled * (.24 + .38 * random())
      const radius = scaled * (.23 + random() * .32)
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

  const trunk = peach?.trunk ?? 26
  bough(0, -1, 17, -28, -6, -60, trunk)
  bough(-6, -60, -32, -99, -12, -139, trunk * 17 / 26)
  bough(-6, -60, 33, -66, 52, -108, trunk / 2)
  bough(-19, -87, -79, -83, -96, -117, trunk * 11 / 26)
  if (peach) {
    c.save()
    c.globalAlpha *= peach.bark
    line(c, rim, 2.8, -8, -3, -2, -18, -3, -26)
    line(c, bark, 2.7, 12, -4, 15, -19, 12, -30)
    line(c, rim, 1.9, 2, -48, -2, -55, -5, -68)
    oval(c, 8, -23, 4.4, 6.4, rim, .25)
    oval(c, 9, -22, 3, 4.8, bark, .25)
    c.restore()
  }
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
  // 新枝排在原树冠之后，保留原有花簇与蝴蝶落点，不消耗前面枝梢的随机数。
  if (peach) {
    const { shoot, lower, scar } = peach
    const moving = style.season === 'summer' && peach.stormDay != null
    const sprig = (x, y, side, growth) => {
      const sprouting = side < 0 && peach.sprouting
      if (sprouting && stage === 'buds') growth *= .65
      const dx = x + side * 42 * growth, dy = y - 24 * growth
      const u = x + side * 27 * growth, v = y - 4 * growth

      c.save()
      c.globalAlpha *= ease(growth * 5)
      bough(x, y, u, v, dx, dy, 3 + 5 * growth)
      bough(dx, dy, dx + side * 7, dy - 3, dx + side * 12, dy - 11, 2.7)
      if (sprouting && (stage === 'buds' || stage === 'bloom' || stage === 'green')) {
        // 新梢第一春只长嫩叶，旁边的大枝已经开花。留出断口。
        const leaf = stage === 'buds' ? 5 : 8
        oval(c, dx - 9, dy - 8, leaf, leaf * .45, foliage[2], .42)
        line(c, foliage[4], 1, dx - 6, dy - 7, dx - 13, dy - 10)
        oval(c, dx - 3, dy - 11, leaf * .9, leaf * .43, foliage[3], -1.25)
      } else if (stage === 'buds') {
        oval(c, dx, dy, 3.4, 5, night ? '#da8197' : '#f58b98', side * .6)
      } else if (snow) {
        line(c, snow, 2.5, x, y - 3, u - side * 3, v - 6, dx, dy - 1)
      } else if (stage === 'sparse') {
        oval(c, dx, dy + 4, 4, 9, foliage[3], side * .52)
      } else if (stage !== 'bare') {
        cluster(dx + side * 5, dy - 6, 6 + growth * 12)
      }
      c.restore()
    }
    bough(4, -39, -12, -40, -24, -55, 10)
    // 先画右枝，避免左枝折断后改变另一侧花簇的随机数。
    sprig(10, -32, 1, lower)
    sprig(-21, -52, -1, moving ? 0 : shoot)
    if (scar && !moving) {
      c.save()
      c.globalAlpha *= scar
      drawScar(c, night ? 1 : 0, bark, rim)
      c.restore()
    }
  }
  if (growth < .999) c.restore()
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

function drawScar(c, darkness, bark, rim) {
  oval(c, -24, -55, 4.8, 3.4, mixColor('#f3c28c', '#917261', darkness), -.72, bark)
  oval(c, -24, -55, 2, 1.4, rim, -.72)
}

// 折前绕枝杈受风，折后沿抛物线跌落。枝梢先触地，余下的叶子慢慢飘进草丛。
export function drawStormBranch(c, { x, y, size }, age, leaves, { darkness, windSpeed = 0 }) {
  const bark = mixColor('#542f27', '#251e31', darkness)
  const rim = mixColor('#b57249', '#795968', darkness)
  c.translate(x, y)
  c.scale(size, size)
  c.lineCap = 'round'
  if (age >= 0) {
    c.save()
    c.globalAlpha *= ease(age / .24)
    drawScar(c, darkness, bark, rim)
    c.restore()
  }
  if (age >= 7) return
  const strain = ease(1 + age / 1.6)
  const bend = strain * (.32 + .055 * Math.sin(10 * Math.min(0, age)))
  const fall = Math.max(0, Math.min(1, age / .94))
  const settle = ease((age - .7) / .48)
  c.save()
  c.globalAlpha *= 1 - ease((age - 3) / 4)
  c.translate(-21 + windSpeed * 12 * fall, -52 + 41 * fall * fall + 4 * settle)
  c.rotate(-bend - .45 * fall + .31 * settle - .08 * windSpeed * (1 - fall))
  const bough = branchPainter(c, bark, rim)
  bough(0, 0, -27, -4, -42, -24, 8)
  bough(-42, -24, -49, -27, -54, -35, 2.7)
  for (let i = 0; i < 58; i++) {
    const a = i * 2.4, r = 17 * Math.sqrt(i / 58)
    const dx = Math.cos(a) * r, dy = Math.sin(a) * r * .78
    const shade = dy > 0 ? i % 3 : 1 + i % 3
    oval(c, -47 + dx, -30 + dy, 4 + i % 3, 2.6, leaves[shade], a)
  }
  c.restore()
  for (let i = 0; i < 6; i++) {
    const p = (age - .08 * i) / (1.2 + i * .24)
    if (p <= 0 || p >= 1) continue
    c.save()
    c.globalAlpha *= 1 - ease((p - .7) / .3)
    const drift = windSpeed * (16 + i * 6) * p + Math.sin(p * 8 + i) * 8
    oval(c, -78 + drift, -64 + 60 * p, 5, 2.4, leaves[i % 4], p * 7 + i)
    c.restore()
  }
}
