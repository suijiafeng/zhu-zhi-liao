import { ease } from '../../environment/time.js'
import { homeGrip } from '../../grip.js'
import { airFade, depthScale, waterDepth } from '../perspective.js'
import { peachPosition } from '../village.js'
import { oval, fill, stroke, line, lerp, eye, splash } from '../ink.js'

// 先计算停落位置，码头上的猫可以追踪蝴蝶，最后才在它前面画翅膀。
export function traceInsect(s, t, state) {
  const { dock, motion, w, shore } = s
  const butterfly = s.life === 'butterfly'
  const progress = s.titleScreen ? s.lifeProgress : null
  const u = progress == null ? (t + 2.8) % 13 : 1.2 + progress * 9.1
  let x, y, depth, scale
  if (butterfly) {
    const { x: catX, y: catY, size } = dock.cat
    const visit = ease((u - 1.2) / 4.6) * (1 - ease((u - 6.3) / 4))
    // 从柳梢绕到栈桥，越靠近猫，翼展和每一拍的位移越大。
    depth = lerp(.29 + .1 * Math.cos(t * 1.6), 1, visit)
    scale = .43 * depthScale(s, depth)
    const drift = (1 - visit) * scale
    x = lerp(w * .21, catX + 74 * size, visit) + drift * 115 * Math.cos(2.45 * t)
    y = lerp(shore - 144, catY - 74 * size, visit) + drift * 83 * Math.sin(t * 3.7) + scale * 10 * Math.cos(t * 7.6)
    if (progress != null) {
      const tree = peachPosition(s)
      const out = ease(progress / .43)
      const shoot = s.stormStory?.days > 0 && s.stormStory.days < 365 && s.season === 'spring'
      x = lerp(tree.x - (shoot ? 39 : 65) * tree.size, x, out)
      y = lerp(tree.y - (shoot ? 69 : 146) * tree.size, y, out) - 42 * Math.sin(out * Math.PI)
      depth *= .15 + .85 * out
      scale = .43 * depthScale(s, depth)
    }
  } else {
    const phase = progress == null ? (t + 1.6) % 6 : .4 + progress * 5.5
    const down = ease((phase - 1) / 1.8) * (1 - ease((phase - 2.8) / .6))
    // 夏渡让鸭后驶过钓位。蜻蜓离开竿尖，改在船和荷塘之间的近水点一下。
    const ferry = progress != null && s.dayIndex == null && s.duckCrossing
    const approach = ferry ? ease((progress - .23) / .16) : 0
    const near = Math.min(dock.water * .57, 145)
    const waterline = shore + lerp(dock.water * (.31 + .07 * Math.sin(.83 * t)), near, approach)
    depth = waterDepth(s, waterline)
    scale = .38 * depthScale(s, depth)
    // 横屏让出掌心前的水面，窄屏仍在开始按钮右侧。
    const grip = ferry && homeGrip(w, s.h)
    const dipX = grip && !grip.narrow ? Math.min(w * .735, grip.x + grip.dx - .14 * s.h) : w * .735
    x = lerp(w * .82, dipX, approach) + lerp(60, 20, approach) * Math.sin(.79 * t)
    const hover = lerp((91 + 29 * Math.sin(t * 2.5)) * depth, 9, approach)
    y = waterline - 26 * scale - (1 - down) * hover
    const previousDip = state.dip
    state.dip = phase - 2.8
    if (previousDip < 0 && state.dip >= 0) {
      state.ring = state.approach < .02 && state.alarm > 1.8
        ? { x: x + 8 * scale, y: waterline, scale } : null
    }
  }

  // 靠近之后停在竿头。玩家一起手就松开，惊飞后拉开距离再回来。
  const resting = motion.tipX != null && !motion.flying && state.alarm > 2 ? ease((motion.idle - 4) / 2.8) : 0
  const circling = !butterfly && motion.tipX != null && !motion.flying ? motion.steady : 0
  state.approach = lerp(state.approach, Math.max(resting, circling), 1 - Math.exp(-state.dt * 4))
  state.rest = lerp(state.rest ?? 0, resting, 1 - Math.exp(-state.dt * 6))
  // 同一只蜻蜓先在对岸的竿尖稍停，再贴水飞到近岸花梗。老人提竿时它也跟着飞起。
  if (progress != null && !butterfly) {
    const rod = s.fishing
    state.rest = rod ? rod.cast * (1 - rod.lift) * ease(progress / .12) * ease((.38 - progress) / .14) : 0
    if (state.rest) {
      depth = lerp(depth, .13, state.rest)
      scale = .38 * depthScale(s, depth)
      x = lerp(x, rod.x + rod.tipX * rod.size, state.rest)
      y = lerp(y, rod.y + rod.tipY * rod.size - 8 * scale, state.rest)
        - 31 * rod.size * Math.sin(state.rest * Math.PI)
    }
  }
  if (motion.tipX != null) {
    const orbit = 1 - state.rest
    const close = .57 * depthScale(s, 1)
    scale = lerp(scale, close, state.approach)
    depth = lerp(depth, 1, state.approach)
    x = lerp(x, motion.tipX - close * (butterfly ? 4 : 8) + orbit * (74 + 38 * Math.cos(t * 2.3)), state.approach)
    y = lerp(y, motion.tipY - close * (butterfly ? 13 : 26) - orbit * (42 + 29 * Math.sin(t * 2.3)), state.approach)
  }
  // 暴雨前这趟飞行最后落在桃枝，第一阵风把它从枝头吹开。
  const before = s.stormStory?.before
  state.tree = !butterfly && before > -12 && before < 0
  if (state.tree) {
    const tree = peachPosition(s)
    const arrive = ease((before + 11) / 4)
    const flee = ease((before + 3) / 2.5)
    x = lerp(x, tree.x - (79 + 115 * flee) * tree.size, arrive)
    y = lerp(y, tree.y - (92 + 84 * flee) * tree.size, arrive) - 30 * Math.sin(arrive * Math.PI)
    scale = lerp(scale, tree.size * .23, arrive)
    state.rest = arrive * (1 - flee)
    state.ring = null
  }
  state.scale = scale
  state.alpha = airFade(s, depth)
  const burst = 110 * depth * Math.min(state.alarm * 6, 1) * (1 - ease(state.alarm / 1.8))
  state.x = x + (butterfly ? -1 : 1) * .35 * burst
  state.y = Math.max(28, y - burst)
  if (butterfly) s.prey = { x: state.x, y: state.y }
}

// 首年保留经典碧蓝，后续年份按年轮换鹅黄粉蝶、暖橙斑蝶与淡紫蝶。
const butterflyPalettes = [
  { hind: '#244871', hindIn: '#61c8e9', fore: '#17304c', foreIn: '#7ad3e7', vein: '#134668', spot: '#dcfffa', dot: '#ffe378' },
  { hind: '#7d6b26', hindIn: '#f5e27c', fore: '#5d4d1b', foreIn: '#fff2a4', vein: '#7a6320', spot: '#fffce0', dot: '#f09c32' },
  { hind: '#632818', hindIn: '#f28a38', fore: '#3d1914', foreIn: '#ffb856', vein: '#4d1e15', spot: '#fff5d6', dot: '#ffe896' },
  { hind: '#48356e', hindIn: '#b49be8', fore: '#2c214d', foreIn: '#d6c4f8', vein: '#382a59', spot: '#f3edff', dot: '#ffe59c' },
]

function butterflyBody(c, t, rest, pal) {
  c.rotate(-.32 + .42 * Math.sin(t * 1.7) * (1 - rest))
  const wave = .5 + .5 * Math.sin(t * 26)
  const k = lerp(.28 + .72 * wave, .78 + .14 * Math.cos(t * 4), rest)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side * k, 1)
    oval(c, 10, 5, 10, 8, pal.hind, .64, '#fff6ca93')
    oval(c, 10, 5, 7, 6, pal.hindIn)
    oval(c, 15, 9, 2, 2, pal.dot)
    c.beginPath()
    c.moveTo(1, 0)
    c.quadraticCurveTo(9, -23, 26, -19)
    c.bezierCurveTo(27, -3, 19, 5, 1, 0)
    fill(c, pal.fore, '#fff5ce94')
    c.beginPath()
    c.moveTo(3, -1)
    c.quadraticCurveTo(8, -15, 19, -15)
    c.quadraticCurveTo(19, -2, 3, -1)
    fill(c, pal.foreIn)
    line(c, pal.vein, 1.1, 4, -2, 18, -11)
    for (let j = 0; j < 3; j++) oval(c, 23 - j * 2, -15 + 5 * j, 1.4, 1.4, pal.spot)
    c.restore()
    line(c, '#202d37', 1.4, 0, -6, side * 4, -13)
  }
  oval(c, 0, 1, 2.5, 10, '#213245')
}

export function butterfly(c, s, t, state) {
  const year = s.titleScreen && s.yearIndex ? s.yearIndex : 0
  const idx = year ? (year + (s.worldSeed ?? 0)) % butterflyPalettes.length : 0
  const pal = butterflyPalettes[idx]
  c.globalAlpha *= state.alpha
  // 晴暖春日偶现第二只伴飞小蝶，错开节拍相随掠过。
  if (s.titleScreen && s.weather === 'clear' && ((year + (s.worldSeed ?? 0)) & 1)) {
    c.save()
    const dx = -28 * state.scale + 18 * state.scale * Math.cos(t * 2.9)
    const dy = -22 * state.scale + 12 * state.scale * Math.sin(t * 3.5)
    c.translate(state.x + dx, state.y + dy)
    c.scale(state.scale * .74, state.scale * .74)
    butterflyBody(c, t + .7, state.rest * .5, butterflyPalettes[(idx + 1) % butterflyPalettes.length])
    c.restore()
  }
  c.translate(state.x, state.y)
  c.scale(state.scale, state.scale)
  butterflyBody(c, t, state.rest, pal)
}

export function dragonfly(c, s, t, state) {
  if (state.ring) splash(c, state.ring.x, state.ring.y, state.dip, .74 * state.ring.scale)
  const perch = state.tree ? null : s.perch
  const land = perch?.x == null ? 0 : ease((s.lifeProgress - .55) / .2)
  const depart = land && ease((s.lifeProgress - .89) / .11)
  const k = land ? lerp(state.scale, .45 * perch.scale, land) : state.scale
  if (land) {
    const x = lerp(state.x, s.w + perch.x * perch.scale, land)
    const y = lerp(state.y, s.h + perch.y * perch.scale - 8 * k, land)
    const lift = s.quiet && s.duckCrossing ? 15 : 78
    c.translate(lerp(x, s.w + 20 * k, depart), y - (Math.sin(land * Math.PI) * lift + depart * 78) * perch.scale)
  } else c.translate(state.x, state.y)
  c.scale(k, k)
  c.globalAlpha *= state.alpha
  const hovering = (1 - state.rest) * (1 - land + depart)
  c.rotate(-.34 + hovering * .16 * Math.sin(t * 3.8) - land * .95)
  for (const side of [-1, 1]) {
    for (const i of [0, 1]) {
      c.save()
      c.scale(side, 1)
      c.rotate(-.27 + .45 * i + .2 * hovering * Math.sin(t * 39 + i))
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(14, -8, 35, -9, 35, -3)
      c.quadraticCurveTo(28, 4, 0, 0)
      fill(c, '#cbffffb8', '#316881')
      stroke(c, '#fff8c4', .65)
      line(c, '#407466', .7, 1, 0, 31, -4)
      oval(c, 30, -5, 2.6, .9, '#d05425')
      c.restore()
    }
  }
  for (let i = 0; i < 7; i++) oval(c, 0, 3 + i * 3.7, 2.6 - .16 * i, 3.2, '#dd4429', 0, '#652e25')
  oval(c, 0, -1, 4, 7, '#ef5a21', 0, '#6b3120')
  for (const side of [-1, 1]) {
    oval(c, 3 * side, -7, 3.3, 3.2, '#70d9c6', 0, '#324955')
    eye(c, 3 * side, -8, 1.7)
  }
}
