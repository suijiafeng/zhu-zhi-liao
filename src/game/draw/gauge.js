import { BEAT_TICKS, CAT_SCARE_LO, DUET_TARGET_TICKS, FLIGHT_TICKS } from '../constants.js'
import { isSevereWeather } from '../environment/weather.js'
import { CATCH_TICKS, GOLD_TICKS, catchStage } from '../flight.js'
import { isLeisureSinging } from '../modes/leisure.js'
import { practicePinchReady } from '../modes/practice.js'
import { breakThreshold, inZone, isQuietForNap, isScaringCat, zoneBounds } from '../physics.js'
import { clamp } from '../utils.js'

const font = '"PingFang SC", "Microsoft YaHei", sans-serif'

// 弧线用同一条抛物线定位色段和光点，横向位置与速度成正比。
function drawArc(ctx, S, width, leisure) {
  const limit = breakThreshold(S)
  const stage = catchStage(S)
  const pointer = stage ? 1 - (S.caughtAt || S.flight) / FLIGHT_TICKS
    : leisure ? (S.pinched ? 0 : S.speed / limit) : S.speed / .5
  const rise = width * .11
  const x = p => width * (p - .5)
  const y = p => rise * ((2 * p - 1) ** 2 - .48)
  function segment(from, to, color, weight) {
    if (to <= from) return
    const mid = (from + to) / 2
    ctx.beginPath()
    ctx.moveTo(x(from), y(from))
    ctx.quadraticCurveTo(x(mid), 2 * y(mid) - (y(from) + y(to)) / 2, x(to), y(to))
    ctx.strokeStyle = color
    ctx.lineWidth = weight
    ctx.stroke()
  }

  ctx.lineCap = 'round'
  ctx.shadowColor = '#07354088'
  ctx.shadowBlur = 4
  segment(0, 1, '#e8fffe99', 2)
  if (stage) {
    const green = 1 - CATCH_TICKS / FLIGHT_TICKS
    const gold = 1 - GOLD_TICKS / FLIGHT_TICKS
    segment(green, gold, stage === 'green' ? '#ccffcf' : '#73dfab', 5)
    segment(gold, 1, stage === 'gold' ? '#fffaad' : '#ffc956', 5)
  } else if (leisure) {
    segment(0, clamp(pointer, 0, 1), S.leisure.armed ? '#ffdb82' : '#a4f7d1', 4)
  } else {
    const { lo, hi } = zoneBounds(S)
    const cat = S.event?.type === 'cat' && S.event.stage === 'stalk'
    const practiceOrange = S.practice?.step === 2 && !S.practice.faster
    if (cat || practiceOrange) {
      const start = cat ? CAT_SCARE_LO : S.zone.hi + .035
      segment(start / .5, limit / .5, isScaringCat(S) ? '#ffca60' : '#ff9d36', 5)
    }
    segment(limit / .5, 1, S.speed > limit ? '#ff6e51' : '#ffab7b', 2.8)
    segment(lo / .5, hi / .5, inZone(S) && !S.pinched ? '#bcffda' : '#9df4c8', 4.5)
  }

  function bead(p, radius, color) {
    ctx.beginPath()
    ctx.arc(x(p), y(p), radius, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
  }
  bead(0, 2.6, '#fffcf2')
  bead(1, 2.6, '#fffcf2')
  const pos = clamp(pointer, 0, 1)
  ctx.shadowBlur = 0
  bead(pos, 11, '#fff6be47')
  bead(pos, 6.5, '#ffe299')
  bead(pos, 4, '#fffdf5')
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
  if (S.flyCharge >= 100 && S.practice) return ['点「放飞」']
  if (S.practice?.step === 0) return ['慢慢甩']
  if (S.practice?.step === 2 && !S.practice.faster) return ['再快一点']
  if (inZone(S)) {
    if (S.fever > 0) return ['稳住，每拍双倍']
    return S.practice ? ['保持这个速度'] : null
  }
  if (S.speed > zoneBounds(S).hi) return ['慢一点，回绿区']
  if (!S.practice && S.tick > 180) return null
  return [S.speed > .035 ? '快一点，进绿区' : '按住画圈']
}

function gauge(ctx, S, x, y, hint, leisure = false) {
  const width = S.layout.gaugeWidth
  ctx.save()
  ctx.translate(x, y)
  drawArc(ctx, S, width, leisure)
  ctx.restore()
  if (!hint) return

  const [message, progress, color = '#fff3b4'] = hint
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 17px ' + font
  ctx.shadowColor = '#07303c'
  ctx.shadowBlur = 5
  ctx.fillStyle = '#fffee9'
  ctx.fillText(message, x, y - 28, width + 12)
  if (progress != null) {
    ctx.fillStyle = '#143f4888'
    ctx.fillRect(x - 50, y - 44, 100, 3)
    ctx.fillStyle = color
    ctx.fillRect(x - 50, y - 44, 100 * clamp(progress, 0, 1), 3)
  }
  ctx.restore()
}

export function drawSpeedGauge(ctx, S, H, CX) {
  gauge(ctx, S, CX, H - S.layout.gaugeBottom, speedHint(S))
}

export function drawLeisureGauge(ctx, S, CX, H) {
  if (!S.leisure.guide && !S.broken && !S.pinched && !S.leisure.echo && S.speed < .01) return
  const severe = isSevereWeather(S.environment.weather)
  const message = S.broken ? '正在重新系线'
    : S.leisure.echo > 0 ? (severe ? '远处传来回声' : '树梢有回应')
    : S.pinched ? '掐线中'
    : S.leisure.armed ? (severe ? '停一停，听回声' : '停一停，听树梢')
    : isLeisureSinging(S) ? '竹蝉在唱'
    : '慢慢画圈'
  gauge(ctx, S, CX, H - Math.max(65, S.layout.gaugeBottom), [message], true)
}
