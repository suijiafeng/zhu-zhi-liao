import { mixColor, mixPalette } from './color.js'
import { peachHistory } from '../environment/bankHistory.js'
import { mapleGrowth, peachInBloom } from '../environment/vegetation.js'
import { windAt, windDirection } from '../environment/wind.js'
import { branchPainter, drawSeasonLayers } from './foliage.js'
import { peachPosition } from './village.js'
import { bead, glint } from './waterDrops.js'
import { snowLoad, snowFall, frostTwig } from './branchSnow.js'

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
const autumnLeaves = [
  ['#682e22', '#a53f23', '#f69238'],
  ['#a4351c', '#df5421', '#ffd16a'],
  ['#cb561a', '#f59120', '#ffdc72'],
  ['#e78520', '#ffc83d', '#fff1a1'],
]
const autumnNight = [
  ['#361d32', '#5b2431', '#bd5030'],
  ['#642537', '#982e34', '#ea7754'],
  ['#832b22', '#c14c24', '#f2a847'],
  ['#ab4c21', '#e28a2c', '#ffca6b'],
]
const winterLeaves = [
  ['#162c37', '#204153', '#738798'],
  ['#183e47', '#31656b', '#98bcbf'],
  ['#305661', '#67968d', '#cee8eb'],
  ['#40736d', '#82ab9a', '#e5f6fa'],
]
const winterNight = [
  ['#0d1c33', '#153352', '#5181a5'],
  ['#0d2840', '#26455e', '#709db8'],
  ['#192e49', '#395668', '#abbdd2'],
  ['#20536e', '#6092a4', '#d0dcfe'],
]
// 老竹经年由翠转微黄，再由新篁接替，保持淡雅不夺主景。
const agedBambooSun = [
  ['#474b23', '#6b6a26', '#bfa84f'],
  ['#5a5b21', '#8c8328', '#d9c45b'],
  ['#7a7624', '#b6a736', '#f4df7a'],
  ['#a3992d', '#d5c548', '#fff1a6'],
]
const agedBambooMoon = [
  ['#1a2526', '#2b392d', '#798959'],
  ['#25332a', '#3c503a', '#8c9a66'],
  ['#354833', '#586d4c', '#b6bd7a'],
  ['#56633b', '#86894c', '#e5bf68'],
]

function bambooAge(worldYears, side, slot) {
  const period = 14 + (slot % 3) * 3
  const phase = ((worldYears + slot * 4.3 + (side < 0 ? 6.5 : 0)) % period) / period
  if (phase < .14) return 0
  if (phase > .9) return (1 - phase) / .1 * .42
  return ((phase - .14) / .76) * .42
}

function mixLeafPalette(a, b, amount) {
  return amount <= .01 ? a : a.map((shades, i) => mixPalette(shades, b[i], amount))
}

function leafPalette(season, darkness) {
  const sun = season === 'autumn' ? autumnLeaves : season === 'winter' ? winterLeaves : sunLeaves
  const moon = season === 'autumn' ? autumnNight : season === 'winter' ? winterNight : moonLeaves
  if (darkness === 0) return sun
  if (darkness === 1) return moon
  return sun.map((shades, i) => mixPalette(shades, moon[i], darkness))
}

const lobes = [[-4, -18], [5, -10], [12, -30], [15, -16], [30, -24],
  [24, -8], [45, 0], [23, 7], [32, 20], [14, 14], [11, 28], [5, 10], [-4, 17]]

function maple(ctx, shades) {
  ctx.beginPath()
  ctx.moveTo(0, 0)
  for (const [x, y] of lobes) ctx.lineTo(x, y)
  ctx.closePath()
  ctx.fillStyle = shades[1]
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = shades[0]
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-8, 0)
  ctx.lineTo(37, 0)
  ctx.moveTo(24, -18)
  ctx.lineTo(3, 0)
  ctx.lineTo(26, 16)
  ctx.strokeStyle = shades[2]
  ctx.stroke()
}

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

// 每段雪沿主枝取三个控制点，越陡的枝段留雪越薄。
function snowCaps(ctx, reach, rise, bend, index, colors, load, t) {
  const at = u => u * rise + 2 * u * (1 - u) * bend
  const count = Math.ceil(reach / 76)
  for (let i = 0; i < count; i++) {
    const p = i * 3.7 + index
    const a = (i + .08) / count
    const b = (i + .85 + .14 * Math.sin(p)) / count
    const mid = (a + b) / 2
    const slope = (rise + 2 * bend * (1 - 2 * mid)) / reach
    const extra = load && mid > .56 ? (load.weight - .49) * colors.shedding * .95 : 0
    const depth = colors.snowDepth * (1 + .26 * Math.cos(p) + extra) / Math.hypot(1, slope)
    const x = a * reach, y = at(a)
    const end = b * reach, bottom = at(b)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x, y - depth, mid * reach, at(mid) - depth * 1.45, end, bottom - 1)
    ctx.quadraticCurveTo(mid * reach, at(mid) + 1, x, y)
    ctx.fillStyle = colors.snow
    ctx.fill()
    ctx.strokeStyle = '#89a9c8'
    ctx.lineWidth = 1.2
    ctx.stroke()
    if (colors.sunlit) {
      const pulse = Math.max(0, Math.cos(3 * t + p + colors.side)) ** 28
      glint(ctx, mid * reach, at(mid) - depth * .6, 11, pulse * colors.shedding)
    }
  }
}

// 秋枫有独立的木质枝干，从右侧伸入画面。
function mapleCrown(ctx, span, t, breeze, colors) {
  const bark = mixColor('#593227', '#241e32', colors.darkness)
  const rim = mixColor('#b97d57', '#61485b', colors.darkness)
  const sway = breeze * 9 + Math.sin(t * 1.3) * 3
  const limb = branchPainter(ctx, bark, rim)
  ctx.save()
  ctx.lineCap = 'round'
  const fork = span * .23
  const elbow = span * .51
  const height = 82 + sway * .45
  limb(-16, 154, 26, 64, fork, 68, 24)
  limb(fork, 68, fork + 32, 98, elbow, height, 14)
  limb(elbow, height, span * .72, 13, span * .93, 46 + sway, 9)
  limb(9 + fork * .25, 87.5, 36, 170, 67, 228 + sway, 12)
  // 每条小枝用同一根贝塞尔曲线定位叶柄，风吹时一起摆动。
  const twigs = [
    [fork, 68, span * .18, -37], [fork, 68, span * .52, 153],
    [elbow, height, span * .75, -24], [elbow, height, span * .7, 107],
    [span * .93, 46 + sway, span, 95], [span * .93, 46 + sway, span * 1.09, 17],
    [67, 228 + sway, 27, 300], [67, 228 + sway, 115, 269],
    [fork, 68, span * .35, 23], [fork, 68, span * .16, 149],
    [elbow, height, span * .85, 87], [67, 228 + sway, 137, 195],
    [span * .93, 46 + sway, span * .86, 139],
  ]
  twigs.forEach(([x, y, dx, dy], i) => {
    const bow = (i % 2 ? -1 : 1) * 23
    dy += sway + 5 * Math.sin(t * 1.9 + i)
    limb(x, y, (x + dx) / 2 + bow, (y + dy) / 2 - 16, dx, dy, 5)
    for (let j = 1; j <= 4; j++) {
      if ((i * .618 + j * .27) % 1 < colors.maple.shed) continue
      const p = (j + (j === 4 ? 0 : .31 * Math.cos(i * 6.7 + j * 3))) / 4
      const bend = 2 * p * (1 - p)
      const angle = (i + 2) * j * 1.7 + .13 * Math.sin(t * 3 + j) + breeze * .17
      ctx.save()
      ctx.translate(x + (dx - x) * p + bend * bow, y + (dy - y) * p - 16 * bend)
      ctx.rotate(1.34 + 1.17 * Math.sin(angle))
      const k = 1 + .31 * Math.cos(angle)
      ctx.scale(k, k)
      maple(ctx, colors.palette[(i + j) % 4])
      ctx.restore()
    }
  })
  ctx.restore()
}

// 竹节上只长成簇的披针形竹叶，入秋仍保持竹青色。
function bambooBranch(ctx, x, y, dx, dy, bow, t, breeze, index, colors) {
  const { season, palette, snowDepth } = colors
  const winter = season === 'winter'
  const load = winter && snowLoad(t, index, colors)
  const shake = colors.scare * Math.sin(33 * t + index)
  const flex = breeze * 22 + Math.sin(1.7 * t + index) * 6 + shake * 5
  const bend = bow + flex * .17
  const reach = dx + flex * .27
  const rise = dy + flex + (load?.lift || 0)
  ctx.save()
  ctx.translate(x, y)
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(reach / 2, rise / 2 + bend, reach, rise)
  ctx.strokeStyle = palette[0][0]
  ctx.lineWidth = winter ? 7 : 4
  ctx.stroke()
  ctx.strokeStyle = palette[2][1]
  ctx.lineWidth = 1.4
  ctx.stroke()
  if (snowDepth && index !== 3) snowCaps(ctx, reach, rise, bend, index, colors, load, t)
  const clusters = Math.max(3, Math.round(Math.hypot(dx, dy) / 88))
  const flutterScale = .42 + .95 * Math.abs(breeze)
  for (let i = clusters; i > 0; i--) {
    const u = i / clusters
    const phase = i * 8.1 + index * 5.2
    ctx.save()
    ctx.translate(u * reach, u * rise + 2 * u * (1 - u) * bend)
    ctx.rotate(Math.atan2(rise + 2 * bend * (1 - 2 * u), reach) - breeze * .19)
    const spread = winter ? 1 : 2
    for (let j = -spread; j <= spread; j++) {
      const p = phase + j * 2.7
      const flutter = flutterScale * (.11 * Math.sin(t * 3.4 + p) + .08 * Math.cos(t * 4.7 + p)) + shake * .2
      const size = (82 + 24 * Math.cos(p * 5) + 9 * Math.sin(phase)) * (winter ? .68 : 1)
      const shade = Math.max(0, Math.round(1.36 + .97 * Math.sin(p) + .86 * (u - .5) - index * .09))
      ctx.save()
      ctx.rotate(.28 + j * (.9 / spread) + Math.sin(p) * .27 + flutter * .63)
      if (winter && index % 2 === 0 && j === 0) {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(size * .38, -7, size, 0)
        ctx.strokeStyle = palette[0][0]
        ctx.lineWidth = 3
        ctx.stroke()
        if (colors.rime) frostTwig(ctx, size, colors)
      } else {
        const tip = size * (.23 + .12 * Math.sin(phase) + flutter)
        blade(ctx, size, size * (.13 + .022 * Math.sin(p + t * 2)), tip, palette[shade])
        if (colors.dew && j === 1) {
          ctx.globalAlpha *= colors.dew
          bead(ctx, size, tip, 4.3 + 1.6 * Math.sin(phase), Math.cos(t * 2.4 + phase))
        }
      }
      ctx.restore()
    }
    ctx.restore()
  }
  if (load) snowFall(ctx, reach, rise, bend, load, colors, breeze)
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

export function drawCanopy(ctx, scene, t, wind) {
  const { w, h, darkness, waterside, detailAlpha = 1 } = scene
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
    drawSeasonLayers(ctx, scene, (season, progress) => {
      const tree = !left && season === 'autumn'
      const colors = {
        season, darkness, palette: leafPalette(tree || season === 'winter' ? season : 'summer', darkness),
        side, scare: scene.motion?.scare ?? 0,
        rime: waterside === 'rime' ? detailAlpha : 0,
        dew: waterside === 'dew' ? detailAlpha : 0,
        sunlit: waterside === 'sunlitSnow',
        shedding: waterside === 'bambooSnow' || waterside === 'sunlitSnow' ? detailAlpha : 0,
        snow: mixColor('#fcffff', '#b0d4ef', darkness),
        snowDepth: (season === 'winter' ? 9 * (scene.snowCover ?? 1) : 0) + (scene.snow || 0) * 5,
      }
      if (tree) {
        colors.maple = mapleGrowth(progress)
        if (colors.maple.red < 1) {
          const green = leafPalette('summer', darkness)
          colors.palette = colors.palette.map((shades, i) => mixPalette(green[i], shades, colors.maple.red))
        }
        mapleCrown(ctx, span, t, breeze, colors)
        return
      }
      const agedYears = scene.titleScreen && scene.worldDay != null && season !== 'winter'
        ? Math.max(0, (scene.worldDay - 59) / 365) : null
      const agedPalette = agedYears != null
        ? agedBambooSun.map((shades, i) => mixPalette(shades, agedBambooMoon[i], darkness)) : null
      const agedFor = slot => agedPalette
        ? { ...colors, palette: mixLeafPalette(colors.palette, agedPalette, bambooAge(agedYears, side, slot)) }
        : colors
      bambooBranch(ctx, -23, 74, span * .66, -102, 36, t, breeze, 0, agedFor(0))
      bambooBranch(ctx, -15, -6, span * .84, 71, -44, t, breeze, 4, agedFor(1))
      bambooBranch(ctx, span * .34, -37, span * .64, 92, -4, t, side * wind(x + side * span * scale), 1, agedFor(2))
      bambooBranch(ctx, 36, -40, span * .47, left ? 207 : 184, -77, t, breeze, 2, agedFor(3))
      bambooBranch(ctx, -46, 9, 86, (left ? 250 : 201) + (tall ? 92 : 0), -12, t, breeze, 3, agedFor(4))
      const culmAgeA = agedYears != null ? bambooAge(agedYears, side, 5) : 0
      const culmAgeB = agedYears != null ? bambooAge(agedYears, side, 6) : 0
      culm(ctx, agedFor(5).palette, -32, left ? 307 : 248, .53, 14 * (.94 + .22 * culmAgeA))
      culm(ctx, agedFor(6).palette, -41, left ? 385 : 306, .61, 7 * (.9 + .32 * culmAgeB))
    })
    ctx.restore()
  }
}

export function drawFallingLeaves(ctx, scene, t, wind) {
  drawSeasonLayers(ctx, scene, (season, progress) => fallingLeaves(ctx, scene, season, progress, t, wind))
}

const landing = [.39, .79, .32, .68, .18, .85, .34, .62, .28, .92, .16, .81]

function fallingLeaves(ctx, scene, season, progress, t, wind) {
  const { w, h, shore, darkness = scene.night ? 1 : 0 } = scene
  if (season === 'winter') return
  const spring = season === 'spring'
  if (spring && !peachInBloom(scene)) return
  const peach = spring && peachPosition(scene)
  const autumn = season === 'autumn'
  const falling = autumn ? mapleGrowth(progress).falling : 1
  if (!falling) return
  const palette = leafPalette(season, darkness)
  const opacity = ctx.globalAlpha * falling
  const count = spring ? 12 : autumn ? 8 : 4
  for (let i = 0; i < count; i++) {
    const elapsed = (t + i * 4.8) % (15 + i % 4 * 1.6)
    const afloat = elapsed - 7.5
    if (afloat > 4) continue
    const p = Math.min(1, elapsed / 7.5)
    const phase = elapsed * 2.17 + i * 17
    // 年景每秒过一小时，按离枝时的风向固定落点，换向不会挪走入水的涟漪。
    const direction = scene.dayOfYear ? windAt(scene.dayIndex, scene.hour - elapsed, scene.windSeed) : windDirection(scene, season)
    const source = spring ? peach.x + Math.sin(i * 4) * 98 * peach.size
      : autumn ? w * (.65 + .33 * ((i * .618) % 1)) : w * (landing[i] - direction * .13)
    const room = direction < 0 ? source : w - source
    const travel = spring || autumn ? Math.min(room, w * (spring ? .2 : .72)) * landing[i] : w * .13
    const x = source + direction * travel
    const y = shore + (h - shore) * (spring ? .12 + i % 4 * .06 : .24 + i % 4 * .12)
    const air = wind(x)
    ctx.save()
    ctx.globalAlpha = opacity
    const k = spring ? peach.size * .56 : 1
    if (afloat >= 0) {
      // 水圈留在落点，叶子继续漂流。
      const radius = 3 + (spring ? 15 : 26) * afloat
      ctx.globalAlpha = opacity * .68 * Math.max(0, 1 - afloat * .45)
      ctx.strokeStyle = mixColor('#fffbd2', '#bde9ff', darkness)
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.ellipse(x, y, radius, radius * .17, 0, 0, 2 * Math.PI)
      ctx.stroke()
      ctx.translate(x + 9 * afloat, y + Math.sin(afloat * 3) * 2)
      ctx.globalAlpha = opacity * Math.min(1, 4 - afloat)
      ctx.scale(.25 * k, .12 * k)
    } else {
      const treeGrowth = spring && scene.titleScreen && scene.worldSeed != null && scene.yearIndex != null
        ? .34 + .66 * peachHistory(scene.worldSeed, scene.yearIndex, scene.worldDay).growth : 1
      const top = spring ? peach.y - (158 + Math.cos(i * 5) * 31) * peach.size * treeGrowth : 0
      const sway = k * (46 * Math.sin(phase) + 32 * air) + source - x
      ctx.translate(x + sway * (1 - p), y * p + (top + 9 * Math.sin(phase * 2)) * (1 - p))
      ctx.rotate(.61 * Math.cos(phase) + .29)
      ctx.scale(.25 * k, .23 * k * Math.cos(phase * 1.72))
    }
    if (spring) {
      ctx.beginPath()
      ctx.moveTo(-29, 0)
      ctx.bezierCurveTo(-12, -21, 34, -29, 24, 0)
      ctx.bezierCurveTo(38, 20, -14, 29, -29, 0)
      ctx.fillStyle = mixColor('#ffd7da', '#ffb5c4', darkness)
      ctx.fill()
      ctx.strokeStyle = '#e87488'
      ctx.lineWidth = 3
      ctx.stroke()
    } else if (autumn) {
      ctx.translate(-9, 0)
      ctx.scale(1.7, 1.7)
      maple(ctx, palette[1 + i % 3])
    } else {
      ctx.translate(-45, -5)
      blade(ctx, 93, 13, 19, palette[3])
    }
    ctx.restore()
  }
}
