import { boatPass, ferryAt } from '../environment/boatPass.js'
import { mixColor } from './color.js'
import { airFade, waterDepth } from './perspective.js'
import { villageScale } from './village.js'
import { fill, lerp, line, oval, stroke, tau } from './ink.js'

// 乌篷的竹肋顺着弧顶向外弯，船头一侧露出半圆的舱口。
function cabin(c, ink, rim, dark) {
  const roof = c.createLinearGradient(0, -58, 0, -12)
  roof.addColorStop(0, mixColor('#526f7b', '#36516c', dark))
  roof.addColorStop(.36, ink)
  roof.addColorStop(1, '#11182b')
  c.beginPath()
  c.moveTo(-45, -14)
  c.quadraticCurveTo(-45, -57, -27, -57)
  c.lineTo(54, -57)
  c.lineTo(54, -13)
  c.closePath()
  fill(c, roof, ink, 2)
  for (let i = 0; i <= 5; i++) {
    const x = -27 + i * 16
    c.beginPath()
    c.moveTo(x, -57)
    c.quadraticCurveTo(x - 18, -56, x - 18, -14)
    stroke(c, i % 5 ? '#9db9bd96' : rim, i % 5 ? 1.6 : 2.4)
  }
  line(c, rim, 1.6, -27, -57, 54, -57)
  c.beginPath()
  c.ellipse(54, -14, 19, 43, 0, Math.PI, tau)
  fill(c, '#15192a', rim, 2.4)
  c.beginPath()
  c.ellipse(55, -14, 14, 37, 0, Math.PI, tau)
  fill(c, mixColor('#593826', '#722c1d', dark))
  line(c, ink, 3, 51, -50, 51, -13)
  line(c, ink, 3, 42, -32, 67, -32)
}

// 远侧的手从身后抬到斗笠旁，肘部停下后只摆前臂。另一只手留在桨柄上。
function wave(c, shoulder, greeting, beat, coat, skin, ink, rim) {
  const upper = 1.72 - 2.33 * greeting
  const lower = lerp(2.95, -1.26 + .46 * Math.sin(beat * 3), greeting)
  const elbowX = shoulder + 4 + 15 * Math.cos(upper)
  const elbowY = -50 + 15 * Math.sin(upper)
  const x = elbowX + 13 * Math.cos(lower), y = elbowY + 13 * Math.sin(lower)
  c.save()
  c.globalAlpha *= Math.min(1, greeting * 5)
  oval(c, elbowX, -elbowY * .6, 8, 1.5, coat + '55')
  oval(c, x + 3 * Math.cos(beat), -y * .6, 6, 1.5, skin + '65')
  line(c, ink, 9, shoulder, -50, elbowX, elbowY, x, y)
  line(c, coat, 6, shoulder, -50, elbowX, elbowY, x, y)
  line(c, rim, 1.2, elbowX + 2, elbowY, x + 2, y)
  c.translate(x, y)
  c.rotate(lower)
  oval(c, 3, 0, 5.8, 3.8, skin, 0, ink)
  line(c, skin, 2.8, 2, 2, 4, 5)
  c.restore()
}

function boatman(c, { pull, lift, ink, rim, dark, rest, greeting, turn, beat, shoulder, crew }) {
  // 桨架在船尾。桨叶向后划水，回桨时抬出水面，手柄绕同一支点反向运动。
  const dx = -34 + pull * 16 - 12 * turn, dy = 32 - lift * 18
  const gripX = -94 - .63 * dx, gripY = -24 - .63 * dy
  const coat = mixColor(crew?.successor ? '#367563' : '#276384', '#243450', dark)
  const skin = mixColor('#ffbe7e', '#da9560', dark)
  if (greeting) {
    c.save()
    if (turn) {
      c.translate(2 * shoulder, 0)
      c.scale(-1, 1)
    }
    wave(c, shoulder, greeting, beat, coat, skin, ink, rim)
    c.restore()
  }
  line(c, ink, 7, -78, -18, -70, -37, -60, -17)
  c.beginPath()
  c.moveTo(-81, -30)
  c.quadraticCurveTo(shoulder - 10, -56, shoulder, -56)
  c.quadraticCurveTo(shoulder + 9, -56, -56, -31)
  c.closePath()
  fill(c, coat, ink, 2)
  line(c, rim, 2, -77, -35, -61, -36)
  c.save()
  const look = rest * (1 - turn)
  c.translate(shoulder - 3 + 2 * look, -61 + 2 * (lift - rest))
  c.rotate(-.14 - .08 * pull + .15 * rest - .24 * turn)
  oval(c, 0, 0, 7, 8, skin, 0, ink)
  oval(c, 4 - 8 * look, -1, 4, 7, crew ? mixColor(ink, '#dedbc5', crew.grey) : ink)
  if (crew?.grey) oval(c, -3 + 6 * look, 7, 4 * crew.grey, 4.5 * crew.grey, '#ede6ca')
  if (rest) oval(c, 3.5 - 7 * turn, 1, 1.1 * rest, 1.3 * rest, ink)
  c.beginPath()
  c.moveTo(-16, -2)
  c.lineTo(0, -13)
  c.lineTo(16, -2)
  c.quadraticCurveTo(0, 2, -16, -2)
  fill(c, mixColor('#e1a141', '#af7538', dark), ink, 1.6)
  line(c, rim, 1.7, -15, -3, 0, -13, 15, -3)
  c.restore()
  const x = -94 + dx, y = -24 + dy
  if (turn) {
    c.save()
    c.globalAlpha *= turn
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x - 39, y + 18, x - 101, y + 9)
    stroke(c, '#effff6dc', 2.3)
    c.restore()
  }
  line(c, ink, 4.5, gripX + 2, gripY - 2, x, y)
  line(c, rim, 1.7, gripX + 2, gripY - 3, x, y - 1)
  line(c, '#754533', 6, x - dx * .26, y - dy * .26, x, y)
  line(c, ink, 8, shoulder, -50, shoulder + 4, -40, gripX, gripY)
  line(c, coat, 5, shoulder, -50, shoulder + 4, -40, gripX, gripY)
  oval(c, gripX, gripY, 3, 3, skin)
  if (lift < .2) oval(c, x, y + 1, 12 * (1 - 5 * lift), 1.5, '#e6ffffcc')
}

function lantern(c, t, wind, dark, ink) {
  line(c, ink, 2.6, 78, -19, 78, -49, 92, -52)
  c.translate(90, -52)
  c.rotate(-wind * .34 + .08 * Math.sin(t * 2))
  if (dark > 0) {
    c.save()
    c.globalAlpha *= dark
    const glow = c.createRadialGradient(0, 15, 2, 0, 15, 38)
    glow.addColorStop(0, '#ffce5ded')
    glow.addColorStop(1, '#ff740000')
    c.fillStyle = glow
    c.fillRect(-38, -23, 76, 76)
    c.restore()
  }
  line(c, ink, 2, 0, 0, 0, 11)
  line(c, '#ffaf39', 2.6, 0, 19, 0, 28)
  oval(c, 0, 15, 7.5, 9.5, mixColor('#cc3320', '#ff7320', dark))
  oval(c, 0, 15, 4.6, 8, mixColor('#ff7f31', '#fff2a8', dark))
}

function wake(c, t, dark, pull, shoulder, rest) {
  oval(c, 0, 3, 91, 7, '#081a2b88')
  // 暗篷和灯火在水中被同一列波纹打碎。
  const alpha = c.globalAlpha
  for (let i = 0; i < 15; i++) {
    const wave = Math.sin(i * 1.78 - t * 3.1)
    const y = 5 + i * 2.9
    const x = (4 + i * .45) * wave
    if (i < 11) oval(c, x + 14, y, (i < 3 ? 79 : 53) + 6 * wave, 2, '#0a203746')
    if (shoulder != null && i > 5) {
      const hat = i >= 12
      oval(c, shoulder - 2 + x * .6, y, hat ? 4.6 * (15 - i) : 9 + 3 * wave, 1.6,
        hat ? '#d7973566' : '#173f5966')
    }
    if (dark > 0) {
      c.globalAlpha = alpha * dark * (.8 - i * .042)
      oval(c, 90 + x, y, 9 + 5 * wave, 1.6, i % 3 ? '#ffb648' : '#ffed9a')
      c.globalAlpha = alpha
    }
  }
  // 停桨后尾浪收短，船篷和人的倒影仍在。
  const trail = 1 - .68 * rest
  c.globalAlpha *= trail
  for (const side of [-1, 1]) {
    const crest = side * (19 + 2 * pull) * trail
    c.beginPath()
    c.moveTo(89, -1)
    c.quadraticCurveTo(43, 4 + crest * .45, -107, crest * .58)
    c.quadraticCurveTo(-107 - 48 * trail, crest * .69, -107 - 97 * trail, crest)
    stroke(c, '#d9ffff8c', 1.6)
    line(c, '#ffffec88', 1.3, -93, 2, -93 - 44 * trail, crest * .4, -93 - 82 * trail, crest * .61)
  }
  c.globalAlpha = alpha
}

function bowMark(c, { repaired, weathered, alpha }, dark, ink) {
  c.save()
  c.globalAlpha *= alpha
  c.translate(75, -12)
  c.rotate(-.23)
  if (repaired) {
    const wood = mixColor('#ffdb91', '#814530', weathered)
    line(c, ink, 9, -10, 0, 10, 0)
    line(c, mixColor(wood, '#302133', dark * .82), 7, -10, 0, 10, 0)
    line(c, mixColor('#fff0bc', wood, weathered), 1, -6, -1, 5, -1.4)
    for (const x of [-9, 9]) oval(c, x, 0, 1.3, 1.3, ink)
  } else {
    line(c, ink, 3.7, -12, 3, -3, -.5, 1, 1, 11, -3)
    line(c, mixColor('#ffcd82', '#946746', dark), 1.8, -12, 2, -3, -1.5, 1, 0, 11, -4)
  }
  c.restore()
}

export function prepareBoat(scene, t) {
  if (!scene.boat || scene.boatAlpha === 0) return
  const pass = boatPass(scene, t)
  if (pass.x < -135 * pass.maxScale) return
  // 船夫上岸时与钓客同高。向河心驶近时，船、船夫和尾浪一起放大到航线预留的尺寸。
  const depth = waterDepth(scene, pass.y)
  const scale = lerp(villageScale(scene), pass.maxScale, Math.min(1, depth))
  return { ...pass, depth, scale }
}

export function drawBoat(c, scene, t, pass = prepareBoat(scene, t)) {
  if (!pass) return
  const { x, y, depth, scale, rest, greeting, turn = 0 } = pass
  const { darkness: dark, boatAge: age = t, windSpeed = 0 } = scene
  const crew = ferryAt(scene)
  const beat = age * tau / 2.6
  const pull = lerp(Math.cos(beat), -.56, rest)
  const lift = lerp(Math.max(0, -Math.sin(beat)), 1 - .69 * turn, rest)
  const shoulder = -67 - pull * 5 - 8 * turn
  const ink = mixColor('#24323b', '#090f21', dark)
  const rim = mixColor('#ffdf9e', '#c5925b', dark)
  c.save()
  c.globalAlpha *= (scene.boatAlpha ?? 1) * airFade(scene, depth)
  c.lineCap = c.lineJoin = 'round'
  c.translate(x, y)
  c.scale(scale, scale)
  wake(c, t, dark, pull, scene.boatProgress == null ? null : shoulder, rest)
  c.translate(0, 1.3 * Math.sin(beat + .5))
  c.rotate(.012 * pull + .008 * Math.sin(t * 3.1))
  oval(c, 0, -18, 102, 6, '#975a35', 0, ink)
  cabin(c, ink, rim, dark)
  c.beginPath()
  c.moveTo(-105, -26)
  c.quadraticCurveTo(-12, -1, 109, -29)
  c.quadraticCurveTo(96, -6, 74, 0)
  c.quadraticCurveTo(0, 5, -80, -1)
  c.closePath()
  fill(c, mixColor('#6f3929', '#271926', dark), ink, 2.6)
  c.beginPath()
  c.moveTo(-104, -25)
  c.quadraticCurveTo(-12, 0, 108, -28)
  stroke(c, rim, 2.6)
  c.beginPath()
  c.moveTo(-96, -15)
  c.quadraticCurveTo(-2, 4, 99, -18)
  stroke(c, '#df9465', 1.4)
  if (crew) {
    const patch = (crew.plank - 1) * 44
    const plank = mixColor('#ebb777', '#995537', crew.faded)
    const y = -8 - Math.abs(patch) * .05
    line(c, mixColor(plank, '#382533', dark * .74), 5, patch - 14, y + patch * .025, patch + 14, y - patch * .025)
    for (const side of [-1, 1]) oval(c, patch + side * 10, y - side * patch * .02, 1, 1, ink)
    if (crew.bow) bowMark(c, crew.bow, dark, ink)
  }
  boatman(c, { pull, lift, ink, rim, dark, rest, greeting, turn, beat, shoulder, crew })
  lantern(c, t, windSpeed, dark, ink)
  c.restore()
}
