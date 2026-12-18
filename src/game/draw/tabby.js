import { clamp } from '../utils.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { dockCats } from '../environment/cats.js'
import { washPose } from '../environment/koiVisit.js'
import { daysPerYear, seasons } from '../environment/seasons.js'
import { lerp, oval, stroke } from './ink.js'
import { depthScale, waterDepth } from './perspective.js'

function pose(scene, t, alert, place, together) {
  const { x, y, size, cat, duck } = place
  const { young = 0, old = 0, offset = 0 } = cat
  const { idle = t, start = 0, scare = 0, flying, targetX, targetY } = scene.motion ?? {}
  const wake = Math.max(start, scare, alert)
  const listen = Math.max(start, alert)
  const prey = scene.prey
  const near = prey && scene.life === 'butterfly' && !cat.faceLeft
    ? ease(1 - Math.hypot((prey.x - x) / size - 74, (prey.y - y) / size + 74) / 66)
    : 0
  const attention = (1 - wake) * (scene.lifeAlpha ?? 1)
  const hunt = near * attention * (1 - .65 * old)
  const fish = prey && scene.life === 'koi'
    ? attention * ease((prey.x - x + size * 75) / (size * 180)) : 0
  const gaze = fish ? Math.atan2(prey.y - y + size * 25, Math.max(size * 24, prey.x - x)) : 0
  // 水獭从码头外探头捧贝壳时，猫会停下打盹、转头好奇端详片刻。
  const otter = scene.life === 'otter' && scene.otter ? scene.otter : null
  const curious = otter && !cat.faceLeft
    ? attention * otter.visible * ease((otter.x - x + size * 100) / (size * 280)) : 0
  const otterGaze = curious ? Math.atan2(otter.y - y + size * 16, Math.max(size * 30, otter.x - x)) : 0

  // 放飞和惊吓会打断休息。身体先缩后弹，前爪比头部晚半拍跟上。
  const phase = (idle + offset) % 39
  const quiet = (1 - wake) * (1 - hunt) * (1 - fish) * (1 - curious)
  const sleep = ease((phase - 20 + 7 * old) / 2) * ease((39 - phase) / 2) * quiet
  const bask = scene.weather === 'clear' && !scene.night
    ? quiet * ease(phase / 2) * ease((6 - phase) / 1.4) * (1 - sleep) : 0
  const lick = quiet * ease(phase - 6) * ease(11 - phase) * (1 - sleep)
  const stretch = together ? 0 : quiet * ease((phase - 13) / 1.4) * ease((18 - phase) / 1.5) * (1 - sleep) * (1 - old)
  // 刚来码头时被鱼跃吓得缩回前爪，熟悉水声以后只用目光追鱼。
  const flinch = fish && young ? fish * young * (1 - sleep) * ease((scene.shore + scene.dock.water * .25 - prey.y) / 45) : 0
  const spring = Math.max(flinch, Math.sin(Math.PI * clamp((1 - scare) * 3.7, 0, 1)))
  const pounce = hunt * (.63 + .37 * Math.sin(8 * t))
  const chin = flying ? Math.atan2(targetY - y, Math.max(40, targetX - x)) * .57
    : -.13 - listen * .36 + Math.sin(t * 1.25) * .085
  const tilt = chin + (.13 + .62 * gaze) * fish * (1 - sleep) + (.08 + .48 * otterGaze) * curious * (1 - sleep)
    + (.57 + .12 * Math.sin(8 * t)) * lick + .22 * stretch + .31 * sleep - .17 * bask - .12 * hunt
  const dx = 2 + 7 * fish + 10 * curious + 21 * pounce + 45 * stretch + (together ? 4 : 25) * sleep - 8 * spring
  const dy = -78 - listen * 5 + Math.sin(t * 2.5) + (fish * 14 + curious * 9) * (1 - sleep) + lick * 16 + stretch * 46 + sleep * 55 + old * 7 * (1 - sleep)
  return {
    dx: lerp(dx, 1, duck), dy: lerp(dy, -49, duck), tilt: lerp(tilt, -.44, duck),
    wake: Math.max(wake, curious * .55), sleep, bask, lick, stretch, pounce, spring, start, flinch,
  }
}

function face(c, t, breeze, { dark, white, coat, fur, blaze }, pose) {
  const { tilt, wake, start, spring, lick, sleep, bask } = pose
  c.translate(pose.dx, pose.dy)
  c.rotate(tilt)
  for (const side of [-1, 1]) {
    c.save()
    c.translate(side * 14, -12)
    const flick = .37 * Math.max(0, Math.cos(2.4 * t + side)) ** 20 + .19 * start * Math.sin(29 * t + side)
    c.rotate(side * (.33 - .28 * wake + .55 * spring + .21 * sleep + flick) + breeze * .09)
    c.beginPath()
    c.moveTo(-11, 7)
    c.quadraticCurveTo(-5, -14, 2, -20)
    c.quadraticCurveTo(9, -11, 10, 7)
    c.fillStyle = fur
    c.fill()
    stroke(c, white, 2)
    oval(c, 1, -4, 4.6, 10, '#cc5b37')
    c.restore()
  }
  oval(c, 0, 0, 26, 22, coat)
  oval(c, -18, -1, 7, 2.4, dark, .24)
  oval(c, -18, 6, 6, 1.9, dark, -.18)
  for (const i of [-1, 0, 1]) oval(c, 3 + i * 7, -16, 2.1, 6 - Math.abs(i), dark, -.2)
  if (blaze) {
    c.fillStyle = white
    c.beginPath()
    c.moveTo(1, -20)
    c.quadraticCurveTo(10, -25, 17, -16)
    c.lineTo(12, -6)
    c.lineTo(9, -12)
    c.lineTo(5, -8)
    c.fill()
  }
  oval(c, 14, 11, 14, 9, white, -.4)
  oval(c, 27, 5, 3, 2, '#873923')
  const blink = Math.max(0, Math.cos(t * 1.43 - 2)) ** 110
  const eye = 1 - Math.max(blink, bask, sleep, lick * .9, pose.wash?.close ?? 0)
  oval(c, 16, -2, 3.7, 1 + eye * (4 + wake + spring), '#361c20')
  if (eye > .15) oval(c, 17.4, -3.5, 1.25, 1.4 * eye, '#fff')
  if (lick > .7) oval(c, 21, 15, 3.4, 3.8 + 3.2 * Math.sin(8 * t), '#ce5952', -.15)
  for (let i = -1; i < 2; i++) {
    c.beginPath()
    c.moveTo(13, 8 + i * 2)
    c.quadraticCurveTo(28, 6, 39 + i * 3, 8 + i * 6 + breeze * 2)
    stroke(c, white, 1.2)
  }
}

function paw(c, x, y, u, v, { dark, white, coat }) {
  c.beginPath()
  c.moveTo(x, y)
  c.quadraticCurveTo(x + 4, y * .35 + v * .65, u, v)
  stroke(c, dark, 14)
  stroke(c, coat, 12)
  oval(c, u, v, 8, 5, white)
}

function body(c, t, colors, pose) {
  const { dark, white, coat, round, together, curl } = colors
  const { dx, dy, wake, sleep, stretch, pounce, lick } = pose
  const haunch = -23 - 19 * stretch + 7 * sleep - 4 * pounce
  paw(c, dx, dy + 25, 11 + 55 * stretch, -5, colors)
  c.beginPath()
  c.moveTo(-27, -8)
  c.bezierCurveTo(-48 - sleep * 16 - round * 23, haunch - 28, dx - 13 - round * 22, dy + 32, dx - 16, dy + 2)
  c.lineTo(dx + 13, dy)
  c.bezierCurveTo(dx + 29 + round * 9, dy + 44, dx + 4 + round * 24, -25, dx + 19, -7)
  c.quadraticCurveTo(0, 4, -27, -8)
  c.fillStyle = coat
  c.fill()
  stroke(c, dark, 1.4)
  oval(c, dx + 13, dy * .5, 8 + 9 * round, -dy * .33, white, .06)
  oval(c, -13 - sleep * 6, haunch, 19 + round * 10, 17 + round * 6, coat)
  for (let i = 0; i < 3; i++) {
    const u = i * .22
    oval(c, -18 + u * (dx + 4), haunch - 4 + u * (dy - haunch), 10 - i, 2.8, dark, -.31 - .8 * stretch)
  }
  oval(c, -8, -5, 10, 5, white)
  const flick = Math.max(0, Math.sin(t * 1.65 - .7)) ** 4
  // 下小雨时灰猫把尾巴从身后绕到前爪旁，围住还没长大的白额。
  const lift = lerp(-6 - (21 * flick + 13 * wake) * (1 - sleep) - 32 * stretch, 11, curl)
  const restingTip = colors.blaze ? -42 : -60
  const tip = lerp(together ? restingTip : 40 - 102 * stretch, 76, curl) + Math.sin(2.3 * t) * 6
  c.beginPath()
  c.moveTo(-22, haunch * .36)
  c.bezierCurveTo(-11 - 30 * stretch, 4 + 14 * curl, tip + 7, 6 + 16 * curl, tip, lift)
  stroke(c, dark, 15)
  stroke(c, colors.fur, 12)
  c.setLineDash([4, 10])
  stroke(c, dark, 11)
  c.setLineDash([])
  oval(c, tip, lift, 6.4, 7.3, white)

  const pawX = dx + 17 + 27 * pounce + 9 * stretch - 6 * lick - pose.flinch * 13
  const pawY = -5 - 66 * pounce - 31 * lick - pose.flinch * 25
  if (!pose.wash?.lift) paw(c, dx + 4, dy * .53, pawX, pawY, colors)
}

// 水珠从鱼尾落水处飞过木桩。小猫躲在大猫背后，只有耳尖沾上一点。
function spray(c, pass, x, y, size, small) {
  if (pass.dry || pass.hit <= 0 || pass.hit > pass.flight * 1.16) return
  const endX = x + size * (small ? 19 : 29)
  const endY = y - size * (small ? 92 : 23)
  const arc = 60 * size + .18 * Math.abs(pass.x - endX)
  for (let i = 0; i < 7; i++) {
    const p = pass.hit / (pass.flight * (.86 + .05 * i))
    if (p >= 1) continue
    const u = lerp(pass.x, endX + (i - 3) * 8 * size, p)
    const v = lerp(pass.y, endY, p) - (arc + 13 * size * Math.cos(i * 3)) * 4 * p * (1 - p)
    oval(c, u, v, 2.3 * size, 4.3 * size, '#dcfcff', .93 - 2 * p, '#418fa7')
  }
}

function wash(c, state, colors, pass) {
  const { lift, rub, stroke: sweep } = state.wash
  const x = state.dx + 17 + 13 * lift - 20 * sweep
  const y = lerp(-5, state.dy + 32, lift) - 19 * rub - 19 * sweep
  paw(c, state.dx + 4, state.dy * .53, x, y, colors)
  if (!pass.dry && pass.time >= 0 && pass.time < .72) {
    oval(c, x + 3, y - 4, 3, 3.7, '#b9f5ff', .35, '#4889a1')
    oval(c, x + 4, y - 5, 1, 1, '#fff')
  }
}

// 四爪交替落在木板上。步相按走过的距离计算，慢慢走回来时步幅也会缩短。
function trot(c, colors, distance, returning, state) {
  const { coat, dark, white } = colors
  const stride = (returning ? 74 : 104) - 24 * colors.old
  const phase = distance * Math.PI * 2 / stride
  const back = -38 + 3 * Math.sin(2 * phase)
  const tail = returning ? -49 : -15
  c.beginPath()
  c.moveTo(-28, back)
  c.bezierCurveTo(-55, back + 6, -60, tail, -85, tail - 9 + 6 * Math.cos(phase))
  stroke(c, dark, 14)
  stroke(c, colors.fur, 11)
  c.setLineDash([4, 9])
  stroke(c, dark, 11)
  c.setLineDash([])
  for (const side of [1, -1]) {
    for (const leg of [1, -1]) {
      const beat = phase + (side === leg ? 0 : Math.PI) + leg * .4
      const hip = leg * 25
      const step = Math.sin(beat) * stride * .17
      const lift = Math.max(0, Math.cos(beat)) * 13
      paw(c, hip, back, hip + step, -5 - lift, colors)
    }
    if (side === 1) {
      oval(c, 0, back, 43, 20, coat)
      oval(c, 12, back + 11, 23, 7, white)
      for (const x of [-22, -10, 2]) oval(c, x, back - 11, 3, 8, dark, -.26)
    }
  }
  state.dx = 38
  state.dy = back - 15
  state.tilt = .07 + .08 * Math.sin(2 * phase)
}

function onDeck(scene, cat, held) {
  const { dock, shelter } = scene
  const { cat: anchor, width, base, deckScale } = dock
  const { x: across = 0, arrival = 0, departure = 0, delay = 0, old = 0 } = cat
  // 白额长大后，橘猫往岸边让出一段尾巴的距离。
  const room = cat.id === 'ginger' ? 1.2 : 1
  const home = Math.max(68 * anchor.size, anchor.x + across * room * anchor.size)
  // 上了年纪的猫走到半途歇脚。风暴来时仍要赶在雨前离岸。
  const step = Math.max(arrival, departure)
  const rest = .5 * (ease(step / .4) + ease((step - .6) / .4))
  const away = Math.max(clamp((shelter - .08 - delay) / .68, 0, 1), step + old * (rest - step))
  const returning = arrival > 0 || (!departure && scene.returning)
  // 初见白额时，它从橘猫前爪后探出头。长大后才和大猫一样沿栈桥来去。
  const emerging = cat.id === 'blaze' && cat.age < .1 && arrival > 0 && !shelter
  const travel = held ? 0 : away * (emerging ? 38 * anchor.size : home + cat.size * anchor.size * 112)
  const pass = scene.prey?.splash
  const action = pass && !travel && !held && !shelter && cat.id !== 'silver' ? washPose(pass, cat) : null
  // 栈桥向左下倾斜。灰猫在外侧，叼幼猫前先探到近侧。小猫躲水花时钻到橘猫身后。
  const hide = action?.hide ?? 0
  // 蝴蝶飞近时，朝左的灰猫向后缩身收尾，让白额的前爪能从它面前掠过。
  const duck = cat.faceLeft && scene.life === 'butterfly' && scene.prey && !travel && !cat.carry
    ? (scene.lifeAlpha ?? 1) * ease((180 - Math.hypot(scene.prey.x - home, scene.prey.y - anchor.y) / anchor.size) / 78)
    : 0
  const x = home - travel + (53 * duck - 66 * hide) * anchor.size
  const lane = (cat.y ?? 0) + clamp(-.14 * across, -4, 8) + 14 * (cat.carry?.bend ?? 0) - 24 * hide
  const walk = Math.min(home, travel) / width * 44 * deckScale
  const farEdge = base + (6 - 97 * (1 - x / width)) * deckScale
  const y = Math.max(farEdge + 6 * anchor.size, anchor.y + lane * anchor.size + walk)
  const size = cat.size * depthScale(scene, waterDepth(scene, base + (y - anchor.y)), anchor.size)
  const alpha = emerging ? ease((1 - arrival) / .65) : 1
  return { cat, x, y, size, travel, returning, action, alpha, duck }
}

export function dockCatPlaces(scene) {
  const cats = dockCats(scene)
  const carrier = cats.find(cat => cat.carry?.lift)
  const places = cats.map(cat => onDeck(scene, cat, carrier?.carry.kitten === cat))
  if (carrier) {
    // 白额离开木板后，随灰猫一起从橘猫面前走过。嘴部起伏不改变景深。
    const { kitten, lift } = carrier.carry
    const mother = places.find(p => p.cat === carrier)
    const child = places.find(p => p.cat === kitten)
    child.size = lerp(child.size, mother.size * kitten.size / mother.cat.size, lift)
    child.y = lerp(child.y, mother.y, lift)
    child.lift = lift
  }
  return places.sort((a, b) => a.y - b.y)
}

function coatPalette(cat, darkness) {
  const kind = cat.coat ?? (cat.id === 'silver' ? 'silver' : 'ginger')
  const white = mixColor('#fff7dc', '#ffdb9d', darkness)
  if (kind === 'silver') {
    return { dark: mixColor('#435265', '#212742', darkness), mid: '#8192a1', fur: '#c1d1da', white }
  }
  if (kind === 'tabby') {
    return { dark: mixColor('#513826', '#251c24', darkness), mid: '#926d48', fur: '#cea97b', white }
  }
  if (kind === 'tuxedo') {
    return { dark: mixColor('#1f2536', '#101524', darkness), mid: '#353f52', fur: '#515d72', white }
  }
  if (kind === 'calico') {
    return { dark: mixColor('#5c3624', '#2a1d24', darkness), mid: '#e28f48', fur: '#f6d8a6', white }
  }
  return { dark: mixColor('#a64215', '#652e29', darkness), mid: '#ed822a', fur: '#ffb841', white }
}

function drawCat(c, scene, t, breeze, alert, place, together) {
  const { darkness, shelter } = scene
  const { cat, size, travel, returning, action } = place
  const { offset = 0, round = 0, old = 0, carry, held } = cat
  let { x, y } = place
  t += offset
  const state = pose(scene, t, Math.max(alert, ease(shelter / .11), cat.watch ?? 0), place, together)
  if (carry) {
    const { bend, lift } = carry
    state.dx = lerp(state.dx, lerp(22, 38, lift), bend)
    state.dy = lerp(state.dy, lerp(-45, -53, lift), bend)
    state.tilt = lerp(state.tilt, lerp(.25, .07, lift), bend)
  }
  if (held) {
    x = lerp(x, held.x + 16 * size, held.lift)
    y = lerp(y, held.y + 67 * size, held.lift)
  }
  const pass = scene.prey?.splash
  if (action) {
    state.wash = action
    state.dx += 12 * action.lookDown - 11 * action.flinch
    state.dy += 15 * action.lick + 10 * action.lookDown
    state.tilt += .55 * action.lick + .66 * action.lookDown
    state.lick = Math.max(state.lick, action.lick)
    state.spring = Math.max(state.spring, action.flinch)
    state.flinch = Math.max(state.flinch, action.flinch)
    if (cat.id === 'ginger' || !action.small || !together) spray(c, pass, x, y, size, action.small)
  }
  c.save()
  c.globalAlpha *= place.alpha
  c.translate(x, y)
  c.scale(size, size)
  if (travel ? !returning : cat.faceLeft) c.scale(-1, 1)
  const { dark, mid, fur, white } = coatPalette(cat, darkness)
  const coat = c.createLinearGradient(-31, -11, 21, -28)
  coat.addColorStop(0, dark)
  coat.addColorStop(.34, mid)
  coat.addColorStop(.67, fur)
  coat.addColorStop(1, white)
  const curl = Math.max(cat.curl ?? 0, .8 * place.duck)
  const colors = { dark, white, coat, fur, round, together, old, curl, blaze: cat.id === 'blaze' || cat.blaze }
  if (held) {
    c.translate(-16, -67)
    c.rotate(held.lift * (.16 + .13 * Math.sin(7 * t)))
    c.translate(16, 67)
  }
  c.translate(0, -9 * state.spring)
  if (travel) trot(c, colors, (returning ? -travel : travel) / size, returning, state)
  else body(c, t, colors, state)
  // 灰猫先画，白额沿用它这一帧的嘴部落点，跟随步子起伏。
  if (carry?.lift) {
    const { tilt, dx, dy, spring } = state
    carry.kitten.held = {
      x: x - size * (dx + 19 * Math.cos(tilt) - 12 * Math.sin(tilt)),
      y: y + size * (dy + 19 * Math.sin(tilt) + 12 * Math.cos(tilt) - 9 * spring),
      lift: carry.lift,
    }
  }
  c.save()
  face(c, t, breeze, colors, state)
  c.restore()
  if (state.wash?.lift) wash(c, state, colors, pass)
  if (state.wash?.small && !pass.dry && pass.time >= 0 && pass.time < .45) {
    oval(c, state.dx + 17, state.dy - 25 + 17 * pass.time, 3, 5, '#ccf8ff', 0, '#4889a1')
  }
  c.restore()
}

export function drawTabby(c, scene, t, breeze, alert) {
  const places = dockCatPlaces(scene)
  const story = scene.stormStory
  if (story?.duration > 0 && story.after > -2 && story.after < story.duration) {
    const { width, base, deckScale } = scene.dock
    c.save()
    c.globalAlpha *= ease((story.after + 2) / 2) * ease(1 - story.after / story.duration)
    for (let i = 0; i < 9; i++) {
      const x = width * (.14 + (i * .37) % .68)
      const y = base + (i * 13 % 34 - 6) * deckScale
      oval(c, x, y, 16 + i, 3, '#344e6052', -.1)
      oval(c, x + 5, y - 1, 7 + 2 * Math.sin(t + i), 1, '#e5f9ffd1', -.1)
    }
    c.restore()
  }
  // 码头空下来时，板面上还留着当初小橘猫磨出的爪痕。
  if (scene.titleScreen && scene.worldDay != null) {
    const { x, y, size } = scene.dock.cat
    c.save()
    c.globalAlpha *= ease((scene.worldDay - seasons.spring.start + 1) / daysPerYear)
    c.translate(x + 34 * size, y + 6 * size)
    c.scale(size, size * .6)
    for (let i = -1; i <= 1; i++) {
      oval(c, i * 3, i * 5 + 1.5, 12 - Math.abs(i) * 3, 1.35, '#ffe5ac77', -.25)
      oval(c, i * 3, i * 5, 12 - Math.abs(i) * 3, 1.2, '#462319b3', -.25)
    }
    c.restore()
  }
  // 影子只落在木板上，不能盖住另一只猫的脚。
  for (const { x, y, size, travel, alpha, lift = 0 } of places) {
    c.save()
    c.globalAlpha *= alpha * (1 - lift)
    oval(c, x, y, (travel ? 47 : 36) * size, 7 * size, '#38192638')
    oval(c, x, y, (travel ? 34 : 24) * size, 3 * size, '#38192660')
    c.restore()
  }
  for (const place of places) drawCat(c, scene, t, breeze, alert, place, places.length > 1)
}
