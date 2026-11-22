import { clamp } from '../../utils.js'
import { ease } from '../../environment/time.js'
import { riverResident } from '../../environment/riverLife.js'
import { koiVisit, leapSeconds } from '../../environment/koiVisit.js'
import { frogVisit, turtleVisit } from '../../environment/pondVisits.js'
import { mixColor } from '../color.js'
import { tau, fill, eye, oval, lerp, line, splash } from '../ink.js'
import { airFade, depthScale, pondScale, waterDepth } from '../perspective.js'
import { sparrowBody } from './birds.js'

function fish(c, t, leap, resident) {
  const wave = Math.sin(t * 7.6)
  const sway = 6 * wave
  // 尾鳍滞后于鱼身，游动时向两侧摆，跃起时收拢胸鳍。
  c.beginPath()
  c.moveTo(-24, sway)
  c.quadraticCurveTo(-35, sway * 2 - 11, -45, sway * 1.8 - 10)
  c.quadraticCurveTo(-42, sway * 2, -46, sway * 2 + 10)
  c.quadraticCurveTo(-33, sway * 2 + 8, -24, sway)
  fill(c, '#ffa653', '#faf2b0')
  for (const side of [-1, 1]) {
    oval(c, 2, side * (10 - leap * 4), 11, 4.5, '#ffbe79', side * (-.76 + .3 * wave), '#fff0bb')
  }
  c.beginPath()
  c.moveTo(-30, sway)
  c.bezierCurveTo(-5, -11, 17, -18, 26, 0)
  c.bezierCurveTo(16, 16, -5, 11, -30, sway)
  fill(c, '#fff1cf', '#a34121')
  c.save()
  c.clip()
  oval(c, -18, sway * .48, 9, 6, '#e95f0e')
  const patch = resident ? resident.markings % 9 - 4 : 0
  const split = resident?.markings & 8
  oval(c, -3 + patch, -4, split ? 5 : 9, 8, '#ed4709', resident?.markings & 16 ? .74 : -.56)
  if (resident) oval(c, -5 + patch, -8, 3.1, 3.6, '#fff1cf')
  oval(c, split ? 9 : 6, -1, split ? 3 : 5, 5, '#fb7522')
  oval(c, 20, -6, 7, 8, '#ec4c0e')
  line(c, '#fffbd380', 1.8, -18, sway * .55 - 1, -1, -5, 12, -5)
  c.restore()
  eye(c, 18, -3, 2.1)
}

export function koi(c, s, t, state) {
  const { width, water, pondScale } = s.dock
  // 在木桩和最外圈荷叶之间为鱼尾留空。竖屏时收窄游线，起跳和落水都在水道内。
  const margin = 52 * Math.max(.92, pondScale)
  const left = width + margin
  const right = Math.min(width * 2.04, s.w - 535 * pondScale - margin)
  const route = (right - left) / 2
  const home = s.titleScreen && s.quiet
  const lane = home ? (s.h > s.w ? .19 : .29) : .41
  const span = home ? lane * .32 : .18
  // 抛物线的起点和终点取自同一条椭圆游线，波纹留在各自的落点。
  const cycle = 12
  const resident = riverResident(s)
  // 在场时先从水下游来，游到猫看得见的地方才跃出水面。
  const visit = resident ? s.lifeDuration : 0
  const pass = visit && koiVisit(s, t)
  const age = pass ? pass.age : (t + 5.3) % cycle - 6
  const duration = leapSeconds
  const radius = pass?.dry ? Math.min(route, 66 * pondScale) : route
  const at = u => {
    const turn = pass?.dry ? ease((u + .84) / 2.35) * tau : 0
    const angle = (u - duration / 2) * tau / cycle - (pass ? .88 : 0) + turn
    const y = s.shore + water * (lane + span * Math.cos(angle))
    const depth = waterDepth(s, y)
    return {
      x: left + radius * (1 + Math.sin(angle)), y, angle, depth,
      scale: .74 * Math.min(pondScale, depthScale(s, depth)) * (resident ? .63 + .37 * resident.grown : 1),
    }
  }
  const p = clamp(age / duration, 0, 1)
  const leap = pass?.dry ? 0 : 4 * p * (1 - p)
  // 腾空时按鱼身正下方的水面算远近，猫的视线仍跟着实际高度走。
  const { x, y, angle, depth, scale } = at(age)
  const lift = 84 * scale
  const dx = radius * Math.cos(angle) * tau / cycle
  const dy = -water * span * Math.sin(angle) * tau / cycle
  const pitch = leap ? 4 * lift * (2 * p - 1) * Math.min(1, 6 * leap) / duration : 0
  const bank = Math.atan2(dy + pitch, Math.abs(dx))
  s.prey = { x, y: y - lift * leap }
  if (pass) {
    const hit = at(duration)
    s.prey.splash = { ...pass, x: hit.x, y: hit.y }
  }
  c.save()
  if (pass?.dry) c.globalAlpha *= 1 - ease((age - 1.05) / 1.1)
  c.globalAlpha *= airFade(s, depth)
  oval(c, x + 3 * scale, y + 5 * scale, 27 * scale, 5 * scale, '#09394445', bank * .14)
  c.translate(x, y - lift * leap)
  c.globalAlpha *= (.74 + .26 * leap) * (1 - .38 * s.darkness)
  c.scale((dx < 0 ? -1 : 1) * scale, scale)
  c.rotate(bank)
  c.scale(1, .76 + .24 * leap)
  fish(c, t, leap, resident)
  c.restore()
  function splashAt(elapsed, size) {
    if (elapsed < 0 || elapsed > 1.6) return
    const hit = at(age - elapsed)
    c.save()
    c.globalAlpha *= airFade(s, hit.depth)
    splash(c, hit.x, hit.y, elapsed, hit.scale * size)
    c.restore()
  }
  if (!pass?.dry) {
    splashAt(age, .56)
    splashAt(age - duration, 1)
  }
  splashAt(state.alarm, .4)
}

function frogBody(c, s, t, { crouch, peek, kick = 0, puff = 0 }) {
  const green = mixColor('#84bc2d', '#36805b', s.darkness)
  const rim = '#164733'
  if (!peek) {
    const stretch = Math.abs(kick)
    c.rotate(.45 * kick)
    oval(c, 0, -10, 17, 11, green, 0, rim)
    for (const side of [-1, 1]) {
      oval(c, side * 14, -7 + 7 * stretch, 10, 7, green, side * (.34 + stretch), rim)
      line(c, '#bad849', 3, side * (22 - 6 * stretch), -4 + 7 * stretch,
        side * 12, 17 * stretch, side * (6 + 10 * stretch), 1 + 21 * stretch)
      if (puff > .01) oval(c, side * 15, -14, 8 * puff, 7 * puff, '#fff0a6', 0, '#779333')
    }
    oval(c, 0, -8, 10 + 2 * puff, 6 + Math.sin(t * 6) + 2 * puff, '#f7edaa')
  }
  c.translate(0, peek ? -1 : -21 + 5 * crouch + Math.sin(3 * t))
  oval(c, 0, 0, 18, 9, green, 0, rim)
  for (const side of [-1, 1]) {
    oval(c, side * 11, -6, 7, 8, green, 0, rim)
    oval(c, side * 11, -6, 5, 5, '#ffe98f')
    eye(c, side * 10, -6, 3.6)
  }
  c.beginPath()
  c.moveTo(-9, 2)
  c.quadraticCurveTo(0, 7, 9, 2)
  c.strokeStyle = rim
  c.lineWidth = 1.4
  c.stroke()
}

function startledFrog({ stop, steady }, state) {
  // 平稳甩动时留在水下，停转后探头，再跳回荷叶上。
  const emerge = state.home ? 1.1 : 3
  if (state.alarm > (state.home ? 10.9 : 18) || (steady > .55 && state.alarm > 5.5)) state.alarm = 0
  if (state.alarm > 1.8 && state.alarm < emerge && steady > .15) state.alarm = 1.8
  if (stop > 0 && state.alarm >= .46 && state.alarm < emerge) state.alarm = emerge
  const age = state.alarm
  const peek = age >= .46 && age < emerge + 1.8
  const u = age < .46 ? age / .46 : 1 - ease((age - emerge - 1.8) / .5)
  return { u, peek, crouch: u, hidden: peek && age < emerge, splashAge: age - .46,
    bob: 5 * Math.sin(age * 22) * Math.exp(-4 * age) }
}

export function frog(c, s, t, state) {
  // 蛙栖的叶片与右岸荷塘使用同一缩放，首页收拢时一起让出按钮的位置。
  const k = pondScale(s)
  const resident = riverResident(s)
  const pad = resident?.pad ?? 0
  const x = s.w - (188 + pad * 54) * k, y = s.h - (69 - pad * 14) * k
  const pose = resident && s.lifeDuration ? frogVisit(t, s.lifeDuration) : startledFrog(s.motion, state)
  const { u, sink = 0, hidden, splashAge } = pose
  const bob = 2 * Math.sin(2 * t) + pose.bob
  c.translate(x, y)
  c.scale(k, k)
  oval(c, 0, bob + 4, 48, 13, '#124b3566')
  oval(c, 0, bob, 48, 13, '#548c21', -.04, '#dbe568')
  for (let i = 0; i < 7; i++) {
    line(c, '#bdde626e', 1.4, 1, bob, 42 * Math.sin(i), bob + 12 * Math.cos(i))
  }
  const reach = Math.min(124, (y - s.dock.base) / k + 16)
  const depth = waterDepth(s, y - reach * k * u)
  const size = (resident ? .57 + .23 * resident.grown : .8) * depthScale(s, depth) / depthScale(s, waterDepth(s, y))
  c.globalAlpha *= airFade(s, depth)
  if (!hidden) {
    c.save()
    const waterline = lerp(bob, -reach, u)
    if (sink) {
      c.beginPath()
      c.rect(-240, -340, 480, 340 + waterline)
      c.clip()
    }
    c.translate(-143 * u, waterline - 258 * u * (1 - u) - s.motion.stop * 6 + sink * size)
    c.scale(size, size)
    frogBody(c, s, t, pose)
    c.restore()
  }
  splash(c, -143, -reach, splashAge, .83 * size)
  if ((pose.peek && !hidden) || sink > 0) {
    const amount = sink ? ease((36 - sink) / 12) * ease(sink / 14) : 1
    oval(c, -143, -reach + 3 * size, 22 * size * amount, 2.7 * size * amount, '#e1fdcbad')
  }
}

function drawRider(c, t, ride, x, y, tilt, size) {
  const { hop, next, perch, nap, wake, contact, drift, wobble, depart, peck } = ride
  const leap = Math.sin(Math.PI * perch)
  const steps = Math.sin(Math.PI * hop) + Math.sin(Math.PI * next)
  // 用甲壳的最高点落脚。小龟仰身和滑下斜坡时，两只脚跟着甲壳一起转。
  const feetX = x + 29 * size * Math.sin(tilt)
  const feetY = y - 29 * size * Math.cos(tilt)
  if (drift > 0) {
    c.save()
    c.globalAlpha *= ease(drift / .1)
    c.translate(132 + 24 * (1 - drift) - 12 * wake, -2 - contact * 3)
    for (const side of [-1, 1]) oval(c, 5 * side, 0, 7, 2.8, '#95be31', -.4 * side, '#356730')
    c.restore()
  }
  c.save()
  c.translate(lerp(-10 + 24 * hop + 29 * next, feetX, perch) - 185 * depart,
    lerp(-21 + 11 * next, feetY, perch) - 14 * steps - 35 * leap - 92 * depart)
  c.rotate(tilt * perch * (1 - depart) + .07 * wobble)
  const k = .77 + .15 * size
  c.scale(perch > .45 && wake < .5 ? -k : k, k)
  sparrowBody(c, t, Math.max(leap, depart), 0, nap, peck)
  c.restore()
}

export function turtle(c, s, t, state) {
  const lane = s.titleScreen && s.quiet ? (s.h > s.w ? .22 : .34) : .65
  const y = s.shore + lane * s.dock.water
  const depth = waterDepth(s, y)
  const resident = riverResident(s)
  const visit = resident && s.lifeDuration ? turtleVisit(t, s.lifeDuration, s.season === 'summer') : null
  const rider = visit?.rider
  const k = rider ? s.dock.pondScale : .82 * Math.min(s.dock.pondScale, depthScale(s, depth))
  c.globalAlpha *= airFade(s, depth)
  c.translate(s.dock.width + 96 * k, y)
  c.scale(k, k)
  oval(c, 1, 5, 62, 9, '#063d4366')
  c.beginPath()
  c.moveTo(-55, 0)
  c.quadraticCurveTo(-35, -34, 21, -25)
  c.lineTo(54, -2)
  c.quadraticCurveTo(19, 7, -55, 0)
  fill(c, '#737a72', '#3f615c')
  oval(c, -5, -22, 30, 5, '#c2b79a')
  oval(c, 13, 1, 42, 1.5, '#ffffdc8a')
  const size = resident ? .61 + .39 * resident.grown : 1
  const { climb = 0, slide = 0, shift = 0, tuck = 0 } = visit ?? {}
  const swim = rider?.drift ?? 0
  const shellX = -46 * climb + 84 * slide * (1.35 - .35 * slide) + 5 * shift + 58 * swim
  // 滑到石沿时腹部贴住斜面，入水后留出一截甲壳。麻雀飞起之后小龟才潜下去。
  const sink = rider ? (4 + 16 * size) * slide ** 2 + 8 * Math.sin(Math.PI * slide)
    + size * (9 * rider.contact + 19 * rider.dive) : (6 + 34 * size) * slide ** 2
  const shellY = -24 + (26 + 34 * size) * climb + 20 * slide - 2 * shift + sink
  const tilt = -.58 * ease(climb / .38) + .52 * Math.sin(Math.PI * slide) - .09 * shift
  let stretch = visit?.stretch
  c.save()
  if (visit) {
    if (rider) {
      // 石沿遮住龟身时，先后露出两只前爪。
      for (const [i, grip] of [rider.hop, rider.next].entries()) {
        const reach = grip * ease(climb / .3)
        oval(c, -26 + 16 * i, -16 - 5 * i, 7 * reach, 5 * reach, '#728243')
        for (const dx of [-2, 2]) oval(c, -26 + 16 * i + dx, -13 - 5 * i, 1.5 * reach, 2 * reach, '#d7db89')
      }
      stretch += .96 * swim * (1 - rider.dive)
    }
    // 甲壳由石沿后面升起，滑下时被水面一点点淹没，水花留在触水的位置。
    splash(c, 60, 1, visit.splashAge, .56 * size)
    const lip = ease(climb / .3)
    c.beginPath()
    c.moveTo(-110, 2)
    c.lineTo(-55, 2)
    c.quadraticCurveTo(-37, 2 - 31 * lip, 18, 2 - 26 * lip)
    c.lineTo(54, 2)
    c.lineTo(200, 2)
    c.lineTo(200, -100)
    c.lineTo(-110, -100)
    c.clip()
    c.translate(shellX, shellY)
    c.rotate(tilt)
  } else {
    const dive = state.home ? ease((t - 1.4) / .66) : 0
    if (dive > 0) {
      splash(c, 81, 1, t - 1.88, .52)
      c.translate(dive * 84, dive * 31)
      c.rotate(.45 * dive)
      c.globalAlpha *= 1 - ease((dive - .7) / .3)
    }
    c.translate(-6, -24)
    stretch = ((.9 + .1 * Math.sin(t * 2.2)) * ease((state.alarm - 1.5) / 1.4) +
      (1 - ease(state.alarm / .16))) * (1 - dive)
  }
  c.scale(size, size)
  const step = 7 * Math.sin(t * 7) * Math.sin(climb * Math.PI)
  for (const side of [-1, 1]) {
    const grip = side > 0 ? ease((.57 - climb) / .17) * ease(climb / .34) : 0
    const x = side * (15 + step + 6 * shift - 6 * tuck) + 15 * grip
    const y = -3 - Math.max(0, step * side) - 4 * tuck - 8 * grip
    if (visit) line(c, '#344a2a', 7, 14 * side, -10, x, y)
    oval(c, x, y, 6, 5, '#344a2a')
    if (visit) line(c, '#aebb66', 1.5, x + 2, y + 1, x + 6, y + 3)
  }
  c.save()
  c.translate(12 + 22 * stretch, -8 - 7 * stretch - 4 * shift - 7 * swim)
  c.rotate(-.26 * shift)
  oval(c, -7, 4, 16, 5, '#708342', -.32)
  oval(c, 0, 0, 9, 7, '#9eac57', 0, '#35432a')
  line(c, '#eb6d3d', 2, -7, 0, -3, 2)
  if (rider?.perch > .02 && !tuck) line(c, '#344a2a', 1.6, 1, -2, 3, -1, 5, -2)
  else eye(c, 3, -2, 1.8)
  c.restore()
  c.beginPath()
  c.moveTo(-30, -7)
  c.bezierCurveTo(-18, -39, 19, -37, 27, -7)
  c.quadraticCurveTo(-4, 0, -30, -7)
  const wear = resident ? ease(resident.age / 45) : 0
  fill(c, resident ? mixColor('#798739', '#414e32', wear) : '#475637', '#213422')
  for (let i = -2; i <= 2; i++) oval(c, i * 10, -11, 4.5, 4, '#8b903c')
  // 同一片盾甲上的浅斑终生保留，四周的纹路随年岁加深。
  for (let i = -1; i <= 1; i++) {
    const x = i * 11, y = -21 + i * i * 3
    oval(c, x, y, 5, 4, '#bcc153', i * .3)
    if (resident) {
      const marked = i === resident.markings % 3 - 1
      oval(c, x, y, 3.6, 2.7, mixColor('#bcc153', '#34482b', wear), i * .3)
      oval(c, x, y, 2.2, 1.5, marked ? '#fff2a1' : '#bcc153', i * .3)
    }
  }
  line(c, '#e4d578', 2, -29, -7, 0, -4, 26, -7)
  c.restore()
  if (rider) drawRider(c, t, rider, shellX, shellY, tilt, size)
}
