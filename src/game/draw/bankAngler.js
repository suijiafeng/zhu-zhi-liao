import { boatPass } from '../environment/boatPass.js'
import { basketVisitor } from '../environment/cats.js'
import { fishingAt, fishingSpot } from '../environment/fishing.js'
import { previewSeconds, seasonLength } from '../environment/seasons.js'
import { ease } from '../environment/time.js'
import { peachInBloom } from '../environment/vegetation.js'
import { mixColor } from './color.js'
import { fill, lerp, line, oval, stroke, tau } from './ink.js'
import { peachPosition, villageScale } from './village.js'
import { drawBasketCat } from './basketCat.js'

// 桃树旁的石径接着两级石阶。孩子比大人靠右，按各自走到的位置抬脚。
const childOffset = 35
const pathLength = (scene, x, size) => Math.min(145, (peachPosition(scene).x - x) / size + 31)
const stairRise = x => 3 * (ease((x - 29) / 5) + ease((x - 44) / 5))

// 每次出门都有一条完整的时间线。以足底为原点，坐下、起身只移动髋部以上。
export function prepareFisher(scene) {
  const visit = fishingAt(scene)
  if (!visit) return null
  const { x, seated, walk, cast } = visit
  const size = villageScale(scene)
  const distance = pathLength(scene, x, size)
  const offset = distance * walk
  const rise = stairRise(offset)
  const gait = Math.sin(tau * offset / 39) * ease(offset / 12)
  const lift = cast * (.47 * visit.lift + .53 * visit.catch)
  const hip = -24 + 10 * seated + 1.6 * Math.abs(gait)
  const facing = visit.leaving ? 1 - 2 * ease(walk / .07) : 1
  const gripX = (-10 - 8 * seated + 5 * lift) * facing
  const gripY = hip - 2 - 7 * lift + 1.8 * gait
  const angle = lerp(1.21 + .17 * seated, .24 + .72 * lift, cast) + .04 * gait
  // 走路时把竿收短，放线后竿尖随着手腕转动，漂的位置始终从竿尖推算。
  const length = 37 + 35 * seated
  const cat = basketVisitor(scene, visit)
  if (cat) {
    cat.distance = cat.walk * Math.max(32, Math.min(72, distance - 35))
    cat.x = 34 + cat.distance
    cat.y = rise - stairRise(offset + cat.x)
  }
  return {
    ...visit, cat, x: x + offset * size, y: scene.shore - (9 + rise) * size,
    childY: rise - stairRise(offset + childOffset),
    size, gait, hip, lift, gripX, gripY, facing,
    tipX: gripX - length * Math.cos(angle) * facing, tipY: gripY - length * Math.sin(angle),
  }
}

function drawStone(c, scene) {
  const size = villageScale(scene)
  const x = fishingSpot(scene)
  const end = pathLength(scene, x, size) + childOffset + 8
  const { darkness: dark, snowCover = 0 } = scene
  const edge = mixColor('#645e55', '#1c3042', dark)
  const stoneTop = mixColor('#d2c6ab', '#586771', dark)
  const rim = mixColor('#ffedc5', '#9da3a3', dark)
  c.save()
  c.translate(x, scene.shore - 9 * size)
  c.scale(size, size)
  for (let i = 2; i >= 0; i--) {
    const left = i ? 16 + i * 15 : -32
    const right = i === 2 ? end : i ? 55 : 42
    const top = -3 * i
    c.fillStyle = edge
    c.fillRect(left, top, right - left, 9 - top)
    c.fillStyle = stoneTop
    c.fillRect(left + 1, top, right - left - 2, 6)
    line(c, rim, 2.1, left, top, right, top)
    if (scene.season === 'winter' && snowCover > .15) {
      line(c, '#e2f3fb', 3, left, top - 1, right, top - 1)
    }
  }
  // 石板下的岸砖错缝铺到树后，盖住原先垂在墙边的花草。
  c.fillStyle = mixColor('#b5ab93', '#394856', dark)
  for (let brick = 55; brick < end - 1; brick += 24) c.fillRect(brick, 1, Math.min(23, end - 1 - brick), 6)
  for (let joint = 70; joint < end - 5; joint += 24) line(c, edge, 1, joint, -5, joint, 0)
  line(c, edge, 1, 14, 1, 11, 3, 12, 7)
  oval(c, -27, 5, 4, 2, '#354d37aa')
  oval(c, -22, 6, 2.4, 1.4, '#677441bb')
  c.restore()
}

function creel(c, x, y, ink, rim) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.moveTo(-5, -10)
  c.quadraticCurveTo(0, -26, 5, -10)
  stroke(c, ink, 1.6)
  c.beginPath()
  c.moveTo(-5, -10)
  c.bezierCurveTo(-5, -7, -10, -6, -6, 0)
  c.lineTo(6, 0)
  c.bezierCurveTo(10, -6, 5, -7, 5, -10)
  fill(c, '#b86c30', ink)
  oval(c, 0, -10, 5.4, 1.7, ink, 0, rim)
  for (let i = -4; i <= 4; i += 4) line(c, rim, .85, i, -8, i * 1.35, -1)
  line(c, rim, .9, -7, -5, 0, -4, 7, -5)
  // 同一根朱红绑绳，许多年后年轻人提来的还是这只篓。
  line(c, '#da4228', 2.2, -5, -8, 4, -8, 7, -4)
  c.restore()
}

function umbrella(c, open, wind, ink) {
  c.save()
  c.translate(8, -2)
  c.rotate(-.14 + wind * .1)
  c.globalAlpha *= ease(open * 4)
  line(c, ink, 2, 0, 0, 0, -69)
  c.translate(0, -66)
  c.scale(.1 + .9 * open, 1)
  c.beginPath()
  c.moveTo(-40, 15)
  c.quadraticCurveTo(-19, 0, 0, 0)
  c.quadraticCurveTo(19, 0, 40, 15)
  c.quadraticCurveTo(0, 20, -40, 15)
  fill(c, '#bd382a', ink)
  for (let i = -3; i <= 3; i++) line(c, '#ffb672', 1.2, 0, 0, i * 12, 16 - i * i * .16)
  c.restore()
}

// 同样的两根指头，先分开，再在额前捏一下。
function pinchBrim(c, x, y, amount, ink, skin) {
  const spread = 3.8 - 2.4 * amount
  for (const color of [ink, skin]) {
    for (const side of [-1, 1]) {
      line(c, color, color === ink ? 3.5 : 1.9, x, y, x + 2, y - 3 + side * 1.5, x + 5, y - 4 + side * spread)
    }
  }
}

function child(c, pose, t, ink, skin, { lap = 0, pinch = 0, raise = 0 }) {
  const { seated, gait } = pose
  const hip = -15 + 8 * seated + Math.abs(gait)
  // 收竿后再回望一眼。只转五官和手里的竹竿，转到正面时身体仍有厚度。
  const facing = pose.leaving ? 1 - 2 * ease((pose.walk - .02) / .08) : 1
  const gaze = lerp(facing, -1, raise)
  c.save()
  c.translate(childOffset, pose.childY)
  oval(c, 0, 0, 8, 1.5, '#16263469')
  for (const d of [-1, 1]) line(c, ink, 4, 0, hip, -6 * seated + d * gait * 5, -2)
  oval(c, 0, hip - 4, 6, 8, '#df502a', .1 * facing, ink)
  oval(c, -2 * gaze, hip - 15, 6, 6.5, skin, 0, ink)
  oval(c, -gaze, hip - 19, 6.6, 5, ink, .3 * gaze)
  oval(c, -5.5 * gaze, hip - 13.6, 1.2, 1.3 * Math.abs(gaze), ink)
  const knee = -8 * facing + 9 * lap
  const wrist = hip - 5 + lap + 3 * (1 - facing ** 2)
  const tip = -6 - 5 * facing ** 2
  line(c, skin, 3, 0, hip - 7, knee, wrist)
  c.save()
  c.translate(knee, wrist)
  c.rotate(lerp(.5 * seated * Math.sin(t * 4), -.8, lap))
  line(c, '#6a3722', 1.8, 0, 0, -8 * facing, tip)
  line(c, ink, .7, -8 * facing, tip, -11 * facing, -2)
  oval(c, -11 * facing, -1, 2.6, 3.6, '#ffb326', .4 * facing, ink)
  oval(c, -14 * facing, -3, 3, 1.3, '#d5f5e9', .45 * facing)
  c.restore()
  if (lap) {
    c.globalAlpha *= lap
    const x = -6 - 9 * pinch + (14 + 4 * Math.sin(t * 9)) * raise
    const y = hip - 4 - 11 * pinch - 21 * raise
    const elbow = -1 - 10 * pinch + 12 * raise
    for (const color of [ink, '#df502a']) {
      line(c, color, color === ink ? 5.4 : 3.2, 2, hip - 8, elbow, hip - 4 - 4 * pinch - 10 * raise, x, y)
    }
    oval(c, x, y, 2.6, 2.6 + raise, skin, 0, ink)
    if (pinch > .25) pinchBrim(c, x, y, pinch, ink, skin)
  }
  c.restore()
}

function strawHat(c, scene, reply, ink, rim) {
  const { elder, progress: p, age, left, petal } = scene.fishing
  c.rotate(reply * .34)
  c.translate(0, -3 - 2 * reply)
  c.beginPath()
  c.moveTo(-17, -2)
  c.lineTo(-2, -12)
  c.quadraticCurveTo(1, -14, 17, -2)
  c.quadraticCurveTo(2, 2, -17, -2)
  fill(c, elder ? '#e5a33c' : '#a26532', ink, 1.8)
  line(c, rim, 1.7, -16, -3, 0, -12, 15, -3)
  line(c, '#86502a', 1.4, -8, -7, 7, -7)
  // 花瓣落下那一刻正值花期；此后即便树已转绿，也要等他起身才从帽檐滑落。
  if (!petal && scene.dayIndex == null) return
  const landedAt = (age + left) * .4
  const seasonProgress = scene.seasonProgress - (age - landedAt) / (scene.dayIndex == null ? previewSeconds : 24 * seasonLength('spring'))
  if (!peachInBloom({ ...scene, seasonProgress })) return
  const drop = 1 - ease((p - .31) / .09)
  const slip = ease((p - .805) / .06)
  c.globalAlpha *= (1 - drop) * (1 - slip)
  oval(c, -8 + drop * (33 + 10 * Math.sin(5 * age)) - 20 * slip,
    -9 - 48 * drop + 42 * slip, 3.9, 2.6, '#ffabc6', .35 + drop * 4, '#fff3d9')
}

function angler(c, scene, t, pass, wind) {
  const pose = scene.fishing
  const { reply, lap = 0, hat = 0, hold = 0 } = pass
  const { grey, elder, child: accompanied, progress: p, winter, facing,
    hip, gait, seated, basket: unpack, gripX, gripY, tipX, tipY, lift } = pose
  const { season, darkness: dark, rain } = scene
  const ink = mixColor('#242b36', '#0f1727', dark)
  const skin = mixColor('#ffbb77', '#cc885a', dark)
  const rim = mixColor('#fff0b2', '#d39750', dark)
  const cloth = season === 'autumn' ? '#955130' : season === 'winter' ? '#543646' : '#277486'
  const coat = mixColor(elder ? cloth : '#465994', '#242c44', dark)
  const nap = pose.nap * (.5 - .5 * Math.cos(t * 2)) * (1 - reply) * (1 - lap)
  const shoulder = (-2 - 3 * seated - 3 * nap) * facing
  const head = hip - 24 + 2 * grey + 3 * nap
  const fan = pose.summer && !accompanied
    ? ease((p - .33) / .05) * ease((.52 - p) / .05) * (1 - reply) * (1 - ease(rain * 4)) : 0
  const open = ease(rain * 2.7) * unpack
  if (accompanied) child(c, pose, t, ink, skin, pass)
  if (open) umbrella(c, open, wind, ink)
  oval(c, 0, 0, 19, 2.3, '#16263469')
  // 小凳系在身侧，着地以后两条腿方才撑开。
  const stoolX = 6 * (1 - unpack)
  for (const side of [-1, 1]) {
    const dx = (1 + 5 * unpack) * side
    line(c, '#5c3423', 3, stoolX + dx, -1 - stoolX, stoolX - dx, -11 - stoolX)
  }
  line(c, '#ac5727', 3.5, stoolX - 8 * unpack, -11 - stoolX, stoolX + 8 * unpack, -11 - stoolX)
  if (!winter) creel(c, 10 + 6 * unpack, -7 * (1 - unpack) + gait, ink, rim)
  if (pose.cat?.alpha) drawBasketCat(c, pose, ink, rim, dark)
  for (const side of [-1, 1]) {
    const foot = 8 * gait * side - (13 + 3 * side) * seated
    const y = -2 - Math.max(0, side * gait) * 3
    line(c, ink, 6.8, 0, hip, foot * .58 - seated * 5, hip + 10 * (1 - seated), foot, y)
    line(c, ink, 4.2, foot, y, foot - 4 * facing, y + .1)
    line(c, '#fff1cc', 1.9, foot - 1, y - 3, foot + 2, y - 3)
  }
  c.beginPath()
  c.moveTo(-9, hip)
  c.quadraticCurveTo(-11, head + 3, shoulder, head + 4)
  c.quadraticCurveTo(9, head + 4, 9, hip + 1)
  c.closePath()
  fill(c, coat, ink, 1.8)
  line(c, rim, 1.6, -7, hip - 3, 6, hip - 2)
  if (!winter) {
    c.beginPath()
    c.moveTo(gripX + 3, gripY + 3)
    c.quadraticCurveTo((gripX + tipX) / 2, (gripY + tipY) / 2 - 4 - 7 * lift, tipX, tipY)
    stroke(c, ink, 2.7)
    stroke(c, '#e7b04d', 1.1)
  }
  // 远手持竿，近手抬帽。船走远后近手才重新放回膝盖。
  line(c, ink, 6, shoulder, hip - 12, -8 * facing, hip - 4, gripX, gripY)
  oval(c, gripX, gripY, 3.1, 3.1, skin, 0, ink)
  c.save()
  c.translate(shoulder - 2 * facing, head)
  const headAngle = -.11 - .34 * nap + .13 * reply
  c.rotate(headAngle)
  oval(c, 0, 0, 7.6, 8, skin, 0, ink)
  if (hat) oval(c, .5, -5, 7.9, 5, ink, .18)
  oval(c, 5 * facing, .6, 4, 6, mixColor(ink, '#ece6d2', grey))
  oval(c, -4.6 * facing, -.2, 1.35, 1.55 - 1.08 * nap, ink)
  oval(c, -7.5 * facing, 2.3, 1.9, 1.55, '#df7950')
  if (grey) {
    c.save()
    c.scale(facing, 1)
    c.beginPath()
    c.moveTo(-9, 4)
    c.quadraticCurveTo(-6, 2.6, 1.8, 4)
    c.quadraticCurveTo(1, 8 + 5 * grey, -7, 7 + 6 * grey)
    c.closePath()
    fill(c, mixColor(ink, '#fff5dd', grey), '#855339', .75)
    line(c, '#96452d', 1.25, -6.5, 6, -4.3, 6.1)
    c.restore()
  }
  c.restore()
  // 摘帽先提起来绕过鼻尖，放在膝上再松手。回戴时原路取回。
  const arc = Math.sin(Math.PI * hat)
  const brim = lerp(head, hip + 4, hat) - 10 * arc
  c.save()
  c.translate(shoulder - 2 * facing - 9 * hat - 15 * arc, brim)
  c.rotate(headAngle * (1 - hat) + .45 * arc)
  strawHat(c, scene, reply, ink, rim)
  c.restore()
  const pinch = accompanied ? 0 : pass.pinch ?? 0
  const palm = lerp(9 - 20 * seated, shoulder - 15, reply + pinch)
  const height = lerp(hip + 1 - 5 * seated, head - 10, reply) - fan * 6
  const x = lerp(palm, shoulder - 8 - 11 * arc, hold)
  const y = lerp(height, brim - 6, hold) - pinch * 20
  if (fan) {
    c.save()
    c.translate(x, y)
    c.rotate(-.57 + .41 * Math.sin(7 * t))
    c.globalAlpha *= fan
    line(c, ink, 1.6, 0, 0, 0, -14)
    oval(c, 0, -15, 6.4, 8.6, rim, 0, '#a9662e')
    c.restore()
  }
  const reach = reply + hold + pinch
  const elbow = 5 - 11 * seated - 5 * reach
  line(c, ink, 8, shoulder + 5, hip - 13, elbow, hip - 4 - 6 * reach, x, y)
  line(c, coat, 5, shoulder + 5, hip - 13, elbow, hip - 4 - 6 * reach, x, y)
  oval(c, x, y, 3, 3, skin)
  if (pinch > .25) pinchBrim(c, x, y, pinch, ink, skin)
}

export function drawFisher(c, scene, t, wind) {
  if (!scene.titleScreen) return
  drawStone(c, scene)
  if (!scene.fishing) return
  const { x, y, size, alpha } = scene.fishing
  c.save()
  c.globalAlpha *= alpha
  c.lineJoin = c.lineCap = 'round'
  c.translate(x, y)
  c.scale(size, size)
  angler(c, scene, t, boatPass(scene, t), wind(x))
  c.restore()
}

// 浮漂与水纹在倒影之后画，经过的船和鸭子会自然挡住它们。
export function drawFishingLine(c, scene, t, wind) {
  if (!scene.fishing || scene.fishing.winter) return
  const { x, y, size, tipX, tipY, cast, castAge, age, catch: bite, lift, alpha } = scene.fishing
  if (!cast) return
  const floatX = tipX - 6 * cast + 6 * wind(x) + 17 * bite
  const floatY = lerp(tipY + 18, 19 + 1.1 * Math.sin(t * 4.1) - 56 * lift, cast)
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.globalAlpha *= ease(cast * 3) * alpha
  c.beginPath()
  c.moveTo(tipX, tipY)
  c.quadraticCurveTo(tipX + wind(x) * 12, (tipY + floatY) / 2, floatX, floatY)
  stroke(c, '#372b27bb', 1.8)
  stroke(c, '#fff1bc', 1)
  c.translate(floatX, floatY)
  const ripple = castAge / 1.45
  if (ripple >= 0 && ripple < 1) {
    c.beginPath()
    c.ellipse(0, 0, 33 * ripple, 4 * ripple, 0, 0, tau)
    stroke(c, '#fff9e2', 2.1 * (1 - ripple))
  }
  if (bite) {
    c.save()
    c.globalAlpha *= bite
    c.rotate(.46 * Math.sin(age * 15))
    line(c, '#f3973e', 3.3, -4, 21, 0, 16, 4, 21)
    oval(c, 0, 11, 3.9, 7, '#f9d47b', 0, '#634130')
    oval(c, -1, 8, .8, .8, '#261b22')
    c.restore()
  }
  line(c, '#fef0ae', 2.1, 0, -9, 0, 1)
  oval(c, 0, -2, 2.3, 4, '#eb3c20', 0, '#732723')
  c.restore()
}
