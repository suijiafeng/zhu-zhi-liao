import { BEAT_TICKS, CAT_SCARE_LO, DUET_TARGET_TICKS, FLIGHT_TICKS } from '../constants.js'
import { CATCH_TICKS, GOLD_TICKS, catchStage } from '../flight.js'
import { isLeisureSinging } from '../modes/leisure.js'
import { practicePinchReady } from '../modes/practice.js'
import { breakThreshold, inZone, isQuietForNap, isScaringCat, zoneBounds } from '../physics.js'
import { clamp } from '../utils.js'

const START = -Math.PI / 2 - 1.015
const END = -Math.PI / 2 + 1.015
const angle = fraction => START + (END - START) * clamp(fraction, 0, 1)
const font = '"Kaiti SC", "STKaiti", "Songti SC", "PingFang SC", serif'

function gradient(ctx, top, bottom, ...colors) {
  const g = ctx.createLinearGradient(0, top, 0, bottom)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

function gold(ctx, top, bottom) {
  return gradient(ctx, top, bottom, '#fffac3', '#ffca48', '#c27012', '#fff196', '#db8612')
}

function stroke(ctx, color, width) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function frame(ctx, fill, metal, width = 4) {
  ctx.fillStyle = fill
  ctx.fill()
  stroke(ctx, '#562509', width + 2.5)
  stroke(ctx, metal, width)
  stroke(ctx, '#fff4a8', .8)
}

function oval(ctx, x, y, rx, ry, fill) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
}

function band(ctx, radius, width, color, from = 0, to = 1) {
  if (to <= from) return
  ctx.beginPath()
  ctx.arc(0, 0, radius, angle(from), angle(to))
  stroke(ctx, color, width)
}

function bamboo(ctx, side) {
  ctx.save()
  ctx.scale(side, 1)
  ctx.beginPath()
  ctx.moveTo(83, -59)
  ctx.quadraticCurveTo(63, -94, 26, -100)
  stroke(ctx, '#ffdb72', 1.15)
  ctx.fillStyle = gold(ctx, -105, -62)
  for (const [x, y, tilt] of [[35,-98,-.25], [45,-94,-.58], [51,-91,.45], [60,-85,-.88], [69,-77,.78], [74,-72,-1.2]]) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(-10, -3.8, -23, 1.6)
    ctx.quadraticCurveTo(-10, .5, 0, 0)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}

function dial(ctx, S, leisure) {
  const metal = gold(ctx, -160, -12)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'butt'
  ctx.beginPath()
  ctx.arc(0, 0, 157, START, END)
  ctx.arc(0, 0, 11, END, START, true)
  ctx.closePath()
  frame(ctx, gradient(ctx, -141, -10, '#04846a', '#004437', '#002b25', '#092e21'), metal, 5)
  for (let i = 1; i < 16; i++) {
    const a = angle(i / 16)
    ctx.beginPath()
    ctx.moveTo(0, -10)
    ctx.lineTo(121 * Math.cos(a), 121 * Math.sin(a))
    stroke(ctx, i % 2 ? '#011f2090' : '#a7f7bf30', 1.4)
  }
  bamboo(ctx, 1)
  bamboo(ctx, -1)

  const limit = breakThreshold(S)
  const stage = catchStage(S)
  const pointer = stage ? 1 - (S.caughtAt || S.flight) / FLIGHT_TICKS
    : leisure ? (S.pinched ? 0 : S.speed / limit) : S.speed / .5
  band(ctx, 139, 30, '#251f15')
  band(ctx, 139, 27, leisure ? '#316a6c' : '#4680bf')
  if (stage) {
    const green = 1 - CATCH_TICKS / FLIGHT_TICKS
    const yellow = 1 - GOLD_TICKS / FLIGHT_TICKS
    band(ctx, 139, 27, '#256575', 0, green)
    band(ctx, 139, 27, stage === 'green' ? '#80ff8c' : '#24c979', green, yellow)
    band(ctx, 139, 27, stage === 'gold' ? '#fff9a2' : '#ffc42d', yellow, 1)
  } else if (leisure) {
    // The relaxed mode follows the voice without targets or a danger zone.
    band(ctx, 139, 27, S.leisure.armed ? '#f2c654' : '#66e3b4', 0, pointer)
  } else {
    const { lo, hi } = zoneBounds(S)
    band(ctx, 139, 27, 'rgba(90,170,90,0.85)', lo / .5, hi / .5)
    band(ctx, 139, 25, inZone(S) && !S.pinched ? '#53f440' : '#12b933', lo / .5, hi / .5)
    band(ctx, 139, 27, '#f6a413', hi / .5, limit / .5)
    if (S.mode === 'practice' && S.practice.step === 2 && !S.practice.faster) {
      band(ctx, 139, 27, '#ff9d0b', (S.zone.hi + .035) / .5, limit / .5)
    }
    if (S.event?.type === 'cat' && S.event.stage === 'stalk') {
      band(ctx, 139, 27, isScaringCat(S) ? '#ffb313' : '#ff8010', CAT_SCARE_LO / .5, limit / .5)
    }
    band(ctx, 139, 27, '#e73c22', limit / .5, 1)
    band(ctx, 116, 7, '#00221d')
    band(ctx, 116, 5, S.flyCharge >= 100 ? '#fff69b' : '#ffbe24', 0, S.flyCharge / 100)
  }

  const gloss = ctx.createRadialGradient(0, 0, 125, 0, 0, 153)
  gloss.addColorStop(0, '#43140147')
  gloss.addColorStop(.58, '#fff8ab1f')
  gloss.addColorStop(.91, '#ffffdb4d')
  gloss.addColorStop(1, '#ffffff10')
  band(ctx, 139, 27, gloss)
  band(ctx, 123, 2.5, metal)
  for (let i = 0; i <= 20; i++) {
    ctx.save()
    ctx.rotate(angle(i / 20) + Math.PI / 2)
    ctx.fillStyle = '#fff9dd'
    ctx.fillRect(-.65, -152, 1.3, i % 2 ? 9 : 17)
    if (i % 4 === 0) {
      ctx.beginPath()
      ctx.rect(-3, -161, 6, 8)
      frame(ctx, gold(ctx, -161, -153), '#fdd56a', 1)
    }
    ctx.restore()
  }

  // The hinge sits above the folds. Aim at the actual point on the outer arc.
  const a = angle(pointer)
  const dx = 146 * Math.cos(a)
  const dy = 146 * Math.sin(a) + 68
  const length = Math.hypot(dx, dy)
  ctx.save()
  ctx.translate(0, -68)
  ctx.rotate(Math.atan2(dy, dx))
  ctx.beginPath()
  ctx.moveTo(0, -5)
  ctx.lineTo(length - 15, -2)
  ctx.lineTo(length - 15, -5)
  ctx.lineTo(length, 0)
  ctx.lineTo(length - 15, 5)
  ctx.lineTo(length - 15, 2)
  ctx.lineTo(0, 5)
  ctx.closePath()
  frame(ctx, gradient(ctx, -5, 5, '#ffce67', '#fffde0', '#ffd374'), '#ffdc76', 1.2)
  ctx.restore()
  ctx.beginPath()
  ctx.arc(0, -68, 9, 0, Math.PI * 2)
  frame(ctx, gold(ctx, -77, -59), metal, 2)
  oval(ctx, -2, -71, 3.5, 2, '#fffbc4')
}

function eventHint(S) {
  const ev = S.event
  if (!ev) return null
  const green = S.pinched ? '松开掐线，回绿区' : '稳住绿区'
  switch (ev.type) {
    case 'nap':
      return isQuietForNap(S)
        ? ['保持安静', 1 - ev.t / 240]
        : ['放慢或按住掐线', ev.warn / 60, '#ff7f62']
    case 'duet':
      return ev.stage === 'call'
        ? ['先听三声', 1 - ev.calls / 3]
        : [`接唱 · ${green}`, ev.good / DUET_TARGET_TICKS]
    case 'gust':
      if (ev.active) return [S.pinched ? '先别松开' : '按住掐线', (ev.t - 90) / 60]
      if (!ev.braced || ev.snapped) return null
      return [S.pinched ? '松开掐线' : '借风 · 绿区一拍', S.inZoneFrames / BEAT_TICKS]
    case 'rosin':
      return !ev.got ? [`蹭松香 · ${green}`, ev.t / 220] : null
    case 'golden':
      return !ev.caught ? [`接金蝉 · ${green}`, ev.t / 100] : null
    case 'cat':
      if (ev.stage !== 'stalk') return null
      return [S.pinched ? '松开掐线，进亮橙区' : '稳住亮橙区', ev.scare / 80, '#ffaf39']
    default:
      return null
  }
}

function speedHint(S) {
  const challenge = S.mode === 'classic' || S.mode === 'endless'
  const tooFast = S.speed > breakThreshold(S)
  if (S.flight && (!challenge || (!tooFast && !S.broken))) {
    switch (catchStage(S)) {
      case 'green': return ['点接蝉']
      case 'gold': return ['接蝉双倍']
      case 'caught': return ['收线中']
      default: return ['放飞中']
    }
  }
  if (S.broken) return [S.mode === 'endless' ? '本场结束' : '正在重新系线', 1 - S.broken / 70]
  if (tooFast && (challenge || !S.pinched)) return ['线太紧，慢一点', S.tension, '#ff9279']
  const hint = challenge && eventHint(S)
  if (hint) return hint
  if (S.practice?.step === 3) {
    if (!practicePinchReady(S)) return [S.pinched ? '松开掐线，先甩起来' : '先甩起来']
    return [S.pinched ? '按住别松' : '现在按住掐线']
  }
  if (S.pinched) return [S.practice ? '先松开掐线' : '掐线中']
  if (S.flyCharge >= 100) return ['点放飞']
  if (S.practice?.step === 0) return ['慢慢甩']
  if (S.practice?.step === 2 && !S.practice.faster) return ['再快一点']
  if (inZone(S)) return [S.fever > 0 ? '稳住，每拍双倍' : '保持这个速度']
  if (S.speed > zoneBounds(S).hi) return ['慢一点，回绿区']
  return [S.speed > .035 ? '快一点，进绿区' : '按住画圈']
}

function fan(ctx, S, W, x, y, [message, progress, color = '#ffda65'], leisure) {
  const scale = clamp(W * .24 / 274, .87, 1.04)
  const half = clamp(15 + message.length * 8.8, 72, 116)
  const danger = !leisure && (S.broken || S.speed > breakThreshold(S))
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.translate(0, 37)
  dial(ctx, S, leisure)
  ctx.translate(0, -37)
  ctx.beginPath()
  ctx.moveTo(-half + 11, -19)
  ctx.lineTo(half - 11, -19)
  ctx.quadraticCurveTo(half, -19, half + 4, 0)
  ctx.quadraticCurveTo(half, 19, half - 11, 19)
  ctx.lineTo(-half + 11, 19)
  ctx.quadraticCurveTo(-half, 19, -half - 4, 0)
  ctx.quadraticCurveTo(-half, -19, -half + 11, -19)
  ctx.closePath()
  const jade = gradient(ctx, -19, 19, '#04614b', '#003124', '#004934')
  frame(ctx, danger ? '#852b18' : jade, gold(ctx, -19, 19), 3.6)
  for (const side of [-1, 1]) {
    oval(ctx, side * half, 0, 5.5, 5.5, gold(ctx, -6, 6))
    oval(ctx, side * half - 1, -1, 2, 2, '#fff6ab')
  }
  if (progress != null) {
    const length = half - 22
    ctx.fillStyle = '#001d19'
    ctx.fillRect(-length, 10, length * 2, 4)
    ctx.fillStyle = color
    ctx.fillRect(-length, 10, length * 2 * clamp(progress, 0, 1), 4)
  }
  ctx.restore()

  ctx.save()
  if (progress != null) ctx.translate(0, -3 * scale)
  ctx.font = `bold ${18 * scale}px ${font}`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = danger ? '#fffbdf' : '#fff5c1'
  ctx.fillText(message, x, y, (2 * half - 19) * scale)
  ctx.restore()
}

export function drawSpeedGauge(ctx, S, W, H, CX) {
  fan(ctx, S, W, CX, H - 92, speedHint(S), false)
}

export function drawLeisureGauge(ctx, S, CX, H) {
  const message = S.broken ? '正在重新系线'
    : S.leisure?.echo > 0 ? '树梢有回应'
    : S.pinched ? '掐线中'
    : S.leisure?.armed ? '停一停，听树梢'
    : isLeisureSinging(S) ? '竹蝉在唱'
    : '慢慢画圈'
  fan(ctx, S, S.layout.w, CX, H - 93, [message], true)
}

function spectator(ctx, S, index) {
  // Each child represents a group so every simulated cheer remains visible.
  const beat = S.notes.some(n => n.life > 37 && (n.shieldEarned || S.combo % 3 === index))
  let happy = beat || S.fever > 0
  let jump = beat ? 6 : 0
  for (let i = index; i < S.crowdFaces.length; i += 3) {
    const f = S.crowdFaces[i]
    if (f.wa) happy = true
    jump = Math.max(jump, f.jump)
  }
  if (S.fever) jump = Math.max(jump, 4 + 4 * Math.sin(S.tick * .23 + index * 2))
  if (S.reducedMotion) jump = 0
  const y = (index === 1 ? -13 : -8) - Math.min(9, jump)
  const hair = '#371b17'
  const shirt = ['#e55433', '#297692', '#f08a18'][index]
  const skin = '#ffdcab'
  ctx.save()
  ctx.translate(29 + index * 26, 0)
  ctx.beginPath()
  ctx.moveTo(-12, 13)
  ctx.quadraticCurveTo(-11, y + 2, 0, y + 3)
  ctx.quadraticCurveTo(12, y + 3, 13, 13)
  ctx.closePath()
  ctx.fillStyle = shirt
  ctx.fill()
  stroke(ctx, '#ffe397', 1.5)
  ctx.translate(0, y)
  ctx.rotate((index - 1) * .14)
  if (happy) {
    const side = index ? 1 : -1
    ctx.beginPath()
    ctx.moveTo(side * 8, 16)
    ctx.lineTo(side * 16, 5)
    stroke(ctx, shirt, 7)
    oval(ctx, side * 16, 4, 4.3, 4.3, skin)
    stroke(ctx, '#9a501e', 1)
  }
  if (index === 0) {
    oval(ctx, -12, -9, 6, 6, hair)
    stroke(ctx, '#ffeda3', 1.5)
  }
  oval(ctx, 0, -1, 14.5, 14, hair)
  stroke(ctx, '#ffe7a1', 1.8)
  oval(ctx, 0, 2, 12.3, 10.6, skin)
  ctx.beginPath()
  ctx.moveTo(-13, 0)
  ctx.quadraticCurveTo(-5, -3, 0, -9)
  ctx.quadraticCurveTo(8, -2, 13, -2)
  ctx.quadraticCurveTo(0, -26, -13, 0)
  ctx.fillStyle = hair
  ctx.fill()
  if (index === 1) {
    ctx.beginPath()
    ctx.arc(0, -4, 12, Math.PI + .2, Math.PI * 2 - .2)
    ctx.fillStyle = '#df4425'
    ctx.fill()
    stroke(ctx, '#ffcf59', 1.4)
    oval(ctx, 0, -16, 2, 2, '#ffe398')
  } else if (index === 0) {
    oval(ctx, -11, -7, 4, 4, '#f24626')
    oval(ctx, -11, -7, 1.8, 1.8, '#ffdc64')
  }
  for (const side of [-1, 1]) {
    oval(ctx, side * 8, 5, 2.8, 1.8, '#ff9777')
    if (happy || S.broken) {
      ctx.beginPath()
      ctx.arc(side * 5, 2, 2.4, Math.PI, 2 * Math.PI)
      stroke(ctx, hair, 1.8)
    } else {
      oval(ctx, side * 5, 1.5, 1.6, 2.4, hair)
      oval(ctx, side * 5 - .4, .7, .6, .6, '#fff')
    }
  }
  if (happy || S.broken) {
    oval(ctx, 0, 6.3, happy ? 4.1 : 2, 3.7, '#79201a')
    oval(ctx, 0, 8, happy ? 2.7 : 1.4, 1.6, '#ff8661')
  } else {
    ctx.beginPath()
    ctx.arc(0, 4, 3, .25, Math.PI - .25)
    stroke(ctx, '#802e1e', 1.6)
  }
  ctx.restore()
}

function capsule(ctx, x, width, radius) {
  ctx.beginPath()
  ctx.arc(x + width - radius, 0, radius, -Math.PI / 2, Math.PI / 2)
  ctx.arc(x + radius, 0, radius, Math.PI / 2, Math.PI * 1.5)
  ctx.closePath()
}

export function drawCrowd(ctx, S, W, H) {
  const width = Math.min(W * .50, clamp(W * .36, 300, 448))
  const scale = clamp(width / 340, .76, 1)
  const bar = width / scale - 189
  ctx.save()
  ctx.translate((W - width) / 2, H - 30)
  ctx.scale(scale, scale)
  const metal = gold(ctx, -18, 18)
  capsule(ctx, 0, width / scale, 17)
  frame(ctx, S.fever ? '#892c13' : '#003d30', metal, 4)
  for (const i of [0, 2, 1]) spectator(ctx, S, i)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'center'
  ctx.font = `bold 18px ${font}`
  ctx.fillStyle = '#fff1b1'
  ctx.fillText(S.fever ? `狂欢 ${Math.ceil(S.fever / 60)}s` : '欢呼度', 134, 1, 64)
  capsule(ctx, 172, bar, 9)
  frame(ctx, '#42200d', metal, 2)
  ctx.clip()
  const progress = clamp(S.crowd / (S.mod?.feverThreshold ?? 100), 0, 1)
  ctx.fillStyle = gradient(ctx, -9, 9, '#ffae0b', '#fff586', '#ffb70c', '#eb6908')
  ctx.fillRect(172, -9, bar * progress, 18)
  ctx.restore()
}
