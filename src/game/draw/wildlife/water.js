import { clamp } from '../../utils.js'
import { ease } from '../../environment/time.js'
import { mixColor } from '../color.js'
import { tau, fill, eye, oval, lerp, line, splash } from '../ink.js'
import { airFade, depthScale, pondScale, waterDepth } from '../perspective.js'

function duck(c, chick, beat, alert) {
  const feathers = chick ? '#ffe573' : '#fffbed'
  const outline = chick ? '#995322' : '#547483'
  const head = chick ? 15 : 12
  const lift = (chick ? 23 : 31) + 2 * Math.sin(beat) + 5 * alert
  const reach = 16 + Math.cos(beat) * 2
  // 水线不动，脖子和翅膀随划水轻轻起伏。
  c.beginPath()
  c.moveTo(-33, -17)
  c.bezierCurveTo(-18, -12, -9, -24, 1, -19)
  c.quadraticCurveTo(10, -17, reach - 8, -lift)
  c.lineTo(reach + 8, -lift)
  c.bezierCurveTo(22, -19, 33, -8, 15, 0)
  c.quadraticCurveTo(-21, 6, -33, -17)
  fill(c, feathers, outline, 1.6)
  oval(c, -6, -9 + Math.sin(beat), 16, 7, chick ? '#ffbe36' : '#c1dfe0', .14)
  line(c, '#fffbe0', 2, -19, -13, -10, -10, -4, -10)
  c.translate(reach, -lift)
  c.rotate(.1 * Math.sin(beat) - .15 * alert)
  oval(c, 0, 0, head, head * .96, feathers, 0, outline)
  c.beginPath()
  c.moveTo(head - 3, 1)
  c.quadraticCurveTo(head + 3, 4, head + 11, 3)
  c.quadraticCurveTo(head + 8, 10, head - 4, 7)
  fill(c, '#ff9028', '#a44921')
  oval(c, 0, 5, 3.8, 1.9, '#ffa373')
  eye(c, 4, -2, chick ? 3.4 : 2.65)
}

export function ducks(c, s, t, state) {
  const { w, shore, dock } = s
  const speed = Math.min(w / 15, 96)
  let x = (w * .51 + 80 + t * speed) % (w + 370) - 80
  // 小鸭沿着领头鸭刚游过的水路跟进，整队离开画面后才循环。
  for (let i = 0; i < 3; i++) {
    const beat = t * (i ? 5.6 : 3.8) - i * 1.7
    // 游过木桩和荷丛时沿远侧水道绕行，进入开阔水面再靠近。
    const channel = ease((x - dock.width) / (w * .12)) * ease((w - 320 * dock.pondScale - x) / (w * .12))
    const lane = .17 + channel * (.10 + .055 * Math.sin(2 * tau * x / w)) + .025 * i
    const y = shore + dock.water * (s.titleScreen && s.quiet && s.h > w ? .7 : 1) * lane
    const depth = waterDepth(s, y)
    const size = 1.16 * depthScale(s, depth)
    const alert = 1 - ease(state.alarm / 1.2)
    c.save()
    c.globalAlpha *= airFade(s, depth)
    c.translate(x, y)
    const scale = size * (i ? .55 : 1)
    c.scale(scale, scale)
    oval(c, 1, 4, 32, 5, '#094d5780')
    oval(c, 17, 11 + Math.sin(beat), 11, 2.6, i ? '#ffd76591' : '#ffffe991')
    for (const side of [-1, 1]) {
      const width = 9 + 2 * Math.cos(beat) + 6 * alert
      line(c, '#edfff9af', 1.7, 26, 1, -5, 1 + side * 4, -46, side * width, -68, side * (width + 1))
    }
    duck(c, i > 0, beat, alert)
    c.restore()
    x -= ((i ? 49 : 69) + 3 * Math.sin(beat * .5)) * size
  }
}

function fish(c, t, leap) {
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
  oval(c, -3, -4, 9, 8, '#ed4709', -.56)
  oval(c, 6, -1, 5, 5, '#fb7522')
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
  const radius = (right - left) / 2
  const home = s.titleScreen && s.quiet
  const lane = home ? (s.h > s.w ? .19 : .29) : .41
  const span = home ? lane * .32 : .18
  // 抛物线的起点和终点取自同一条椭圆游线，波纹留在各自的落点。
  const cycle = 12
  const age = (t + 5.3) % cycle - 6
  const duration = .86
  const at = u => {
    const angle = (u - duration / 2) * tau / cycle
    const y = s.shore + water * (lane + span * Math.cos(angle))
    const depth = waterDepth(s, y)
    return {
      x: left + radius * (1 + Math.sin(angle)), y, angle, depth,
      scale: .74 * Math.min(pondScale, depthScale(s, depth)),
    }
  }
  const p = clamp(age / duration, 0, 1)
  const leap = 4 * p * (1 - p)
  // 腾空时按鱼身正下方的水面算远近，猫的视线仍跟着实际高度走。
  const { x, y, angle, depth, scale } = at(age)
  const lift = 84 * scale
  const dx = radius * Math.cos(angle) * tau / cycle
  const dy = -water * span * Math.sin(angle) * tau / cycle
  const pitch = leap ? 4 * lift * (2 * p - 1) * Math.min(1, 6 * leap) / duration : 0
  const bank = Math.atan2(dy + pitch, Math.abs(dx))
  s.prey = { x, y: y - lift * leap }
  c.save()
  c.globalAlpha *= airFade(s, depth)
  oval(c, x + 3 * scale, y + 5 * scale, 27 * scale, 5 * scale, '#09394445', bank * .14)
  c.translate(x, y - lift * leap)
  c.globalAlpha *= (.74 + .26 * leap) * (1 - .38 * s.darkness)
  c.scale((dx < 0 ? -1 : 1) * scale, scale)
  c.rotate(bank)
  c.scale(1, .76 + .24 * leap)
  fish(c, t, leap)
  c.restore()
  function splashAt(elapsed, size) {
    if (elapsed < 0 || elapsed > 1.6) return
    const hit = at(age - elapsed)
    c.save()
    c.globalAlpha *= airFade(s, hit.depth)
    splash(c, hit.x, hit.y, elapsed, hit.scale * size)
    c.restore()
  }
  splashAt(age, .56)
  splashAt(age - duration, 1)
  splashAt(state.alarm, .4)
}

function frogBody(c, s, t, crouch, peek) {
  const green = mixColor('#84bc2d', '#36805b', s.darkness)
  const rim = '#164733'
  if (!peek) {
    oval(c, 0, -10, 17, 11, green, 0, rim)
    for (const side of [-1, 1]) {
      oval(c, side * 14, -7, 10, 7, green, side * .34, rim)
      line(c, '#bad849', 3, side * 22, -4, side * 12, 0, side * 6, 1)
    }
    oval(c, 0, -8, 10, 6 + Math.sin(t * 6), '#f7edaa')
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

export function frog(c, s, t, state) {
  // 蛙栖的叶片与右岸荷塘使用同一缩放，首页收拢时一起让出按钮的位置。
  const k = pondScale(s)
  const x = s.w - 188 * k, y = s.h - 69 * k
  // 平稳甩动时留在水下，停转后探头，再跳回荷叶上。
  const { stop, steady } = s.motion
  const emerge = state.home ? 1.1 : 3
  if (state.alarm > (state.home ? 10.9 : 18) || (steady > .55 && state.alarm > 5.5)) state.alarm = 0
  if (state.alarm > 1.8 && state.alarm < emerge && steady > .15) state.alarm = 1.8
  if (stop > 0 && state.alarm >= .46 && state.alarm < emerge) state.alarm = emerge
  const age = state.alarm
  const peek = age >= .46 && age < emerge + 1.8
  const u = age < .46 ? age / .46 : 1 - ease((age - emerge - 1.8) / .5)
  const bob = 2 * Math.sin(2 * t) + 5 * Math.sin(age * 22) * Math.exp(-4 * age)
  c.translate(x, y)
  c.scale(k, k)
  oval(c, 0, bob + 4, 48, 13, '#124b3566')
  oval(c, 0, bob, 48, 13, '#548c21', -.04, '#dbe568')
  for (let i = 0; i < 7; i++) {
    line(c, '#bdde626e', 1.4, 1, bob, 42 * Math.sin(i), bob + 12 * Math.cos(i))
  }
  const visible = !peek || age >= emerge
  const reach = Math.min(124, (y - s.dock.base) / k + 16)
  const depth = waterDepth(s, y - reach * k * u)
  const size = .8 * depthScale(s, depth) / depthScale(s, waterDepth(s, y))
  c.globalAlpha *= airFade(s, depth)
  if (visible) {
    c.save()
    c.translate(-143 * u, lerp(bob, -reach, u) - 258 * u * (1 - u) - stop * 6)
    c.scale(size, size)
    frogBody(c, s, t, u, peek)
    c.restore()
  }
  splash(c, -143, -reach, age - .46, .83 * size)
  if (peek && visible) oval(c, -143, -reach + 4 * size, 22 * size, 2.7 * size, '#e1fdcbad')
}

export function turtle(c, s, t, state) {
  const lane = s.titleScreen && s.quiet ? (s.h > s.w ? .22 : .34) : .65
  const y = s.shore + lane * s.dock.water
  const depth = waterDepth(s, y)
  const k = .82 * Math.min(s.dock.pondScale, depthScale(s, depth))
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
  // 首页夏日阵雨前先缩头，再沿石头右侧滑入水中。
  const dive = state.home ? ease((t - 1.4) / .66) : 0
  if (dive > 0) {
    splash(c, 81, 1, t - 1.88, .52)
    c.translate(dive * 84, dive * 31)
    c.rotate(.45 * dive)
    c.globalAlpha *= 1 - ease((dive - .7) / .3)
  }
  const stretch = (.9 + .1 * Math.sin(t * 2.2)) * ease((state.alarm - 1.5) / 1.4) +
    (1 - ease(state.alarm / .16))
  c.translate(-6, -24)
  for (const side of [-1, 1]) oval(c, side * 15, -3, 6, 5, '#344a2a')
  c.save()
  c.translate(12 + 22 * stretch * (1 - dive), -8 - 7 * stretch * (1 - dive))
  oval(c, -7, 4, 16, 5, '#708342', -.32)
  oval(c, 0, 0, 9, 7, '#9eac57', 0, '#35432a')
  line(c, '#eb6d3d', 2, -7, 0, -3, 2)
  eye(c, 3, -2, 1.8)
  c.restore()
  c.beginPath()
  c.moveTo(-30, -7)
  c.bezierCurveTo(-18, -39, 19, -37, 27, -7)
  c.quadraticCurveTo(-4, 0, -30, -7)
  fill(c, '#475637', '#213422')
  for (let i = -2; i <= 2; i++) oval(c, i * 10, -11, 4.5, 4, '#8b903c')
  for (let i = -1; i <= 1; i++) oval(c, i * 11, -21 + i * i * 3, 5, 4, '#bcc153', i * .3)
  line(c, '#e4d578', 2, -29, -7, 0, -4, 26, -7)
}
