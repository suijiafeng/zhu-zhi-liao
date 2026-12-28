import { chairVisit } from '../environment/rockingChair.js'
import { daysPerYear, seasons } from '../environment/seasons.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { lerp, line, oval, stroke } from './ink.js'

function toy(c, x, y, swing, ink, worn, facing = 1) {
  c.save()
  c.translate(x, y)
  c.rotate(swing)
  line(c, worn ? '#97503e' : '#d02f20', 1.6, 0, 0, 0, 12)
  oval(c, -2 * facing, 11, 5.6, 2.1, '#d9efdc', .53 * facing, ink)
  oval(c, 0, 15, 6, 3.8, worn ? '#b98944' : '#ffb433', 0, ink)
  line(c, '#ae3123', 1.8, -4 * facing, 14, -4 * facing, 17, -8 * facing, 19)
  oval(c, 3 * facing, 14, 1, 1.2, ink)
  c.restore()
}

export function listenerProgress(visit) {
  if (!visit?.child) return 0
  const p = visit.progress
  return ease((p - .31) / .19) * ease((.83 - p) / .15)
}

// 红衣孩子先站住，才把手里的小竹竿举起来。老人抬头时，玩具刚好荡到眼前。
function listener(c, visit, t, ink) {
  const here = listenerProgress(visit)
  if (!here) return
  const p = visit.progress
  const lift = ease((p - .45) / .09) * ease((.73 - p) / .1)
  const facing = 1 - 2 * ease((p - .69) / .03)
  c.save()
  c.globalAlpha *= ease(here * 2.5)
  c.translate(39 + (1 - here) * 49, -1)
  oval(c, 0, 1, 9, 1.5, '#231c2e6b')
  const step = Math.sin(here * Math.PI * 4) * 5
  for (const d of [-1, 1]) line(c, ink, 4, 0, -14, (3 + step) * d, -2)
  oval(c, 0, -18, 7, 9, '#cc4528', -.15 * facing, ink)
  oval(c, -2 * facing, -30, 7.4, 7.4, '#ffc38a', 0, ink)
  oval(c, -facing, -34, 8, 5, ink, .29 * facing)
  oval(c, 5 * facing, -37, 3.8, 3.8, ink)
  oval(c, -5.8 * facing, -28.4, 1.3, 1.5 * Math.abs(facing), ink)
  // 转身时先将竹竿放低，竹知了从身前绕过，留出脸的位置。
  const wrist = -17 - lift * 6
  const top = lerp(-23, wrist - 16 - lift * 17, facing ** 2)
  line(c, '#ffb87d', 4, 0, -20, -9 * facing, wrist)
  line(c, '#713620', 2.6, -9 * facing, wrist, -18 * facing, top)
  line(c, '#ffd66a', 1.2, -10 * facing, wrist, -19 * facing, top)
  toy(c, -18 * facing, top, .8 * Math.sin(t * 4) * lift, ink, false, -facing)
  c.restore()
}

function sitter(c, visit, t, ink) {
  const { walk, leaving, seated, grey, elder, nap } = visit
  const stride = 7 * Math.sin(walk * 11) * ease(walk * 6)
  const direction = leaving ? 1 - 2 * ease(walk * 6) : 1
  const hip = -26 + 10 * seated + .2 * Math.abs(stride)
  const shoulder = -7 * seated
  const coat = elder ? '#266878' : '#465994'
  const skin = '#ffbf7b'
  const nod = nap * (.72 + .28 * Math.cos(t * 1.8))
  c.save()
  c.translate(-55 * walk, 0)
  for (const d of [-1, 1]) {
    const foot = (19 + 3 * d) * seated + stride * d
    const y = -3 - Math.max(0, d * stride) * .45 - seated * 3
    line(c, ink, 7, 0, hip, foot * .63, hip + 11 * (1 - seated), foot, y)
    line(c, '#ffe7c0', 2, foot - 2, y - 3, foot + 2, y - 3)
    line(c, ink, 4.5, foot, y, foot + 5 * direction, y)
  }
  line(c, ink, 18, 0, hip - 3, shoulder, hip - 14)
  line(c, coat, 15, 0, hip - 3, shoulder, hip - 14)
  const hand = 11 * seated + stride * .7
  line(c, ink, 7, shoulder, hip - 13, -3, hip - 3, hand, hip - 4)
  line(c, '#568e9e', 4.6, shoulder, hip - 13, -3, hip - 3, hand, hip - 4)
  oval(c, hand, hip - 4, 3.4, 2.7, skin)
  c.translate(shoulder - 3 * seated + 3 * nod, hip - 24 + 2 * nod)
  c.rotate(.46 * nod - .18 * seated)
  const hair = mixColor('#403d41', '#fff2db', grey)
  oval(c, 0, 0, 8.7, 9, skin, 0, ink)
  oval(c, -6 * direction, -2, 4.7, 7, hair, 0, ink)
  oval(c, -1, -7, 8.4, 4, hair, 0, ink)
  oval(c, 5 * direction, -.7, 1.6, 1.7 - 1.3 * nap, ink)
  oval(c, 8 * direction, 2, 2.5, 1.9, '#d77347')
  oval(c, 3 * direction, 7, 5.9, 3 + grey * 3, hair, -.25, '#975c40')
  line(c, '#8c412e', 1.3, 3 * direction, 6, 6 * direction, 6)
  c.restore()
}

export function drawRockingChair(c, scene, t, breeze, snow) {
  if (!scene.titleScreen || scene.worldDay == null) return
  const { chairVisit: visit = chairVisit(scene) } = scene
  const { darkness: dark, fog = 0 } = scene
  const years = scene.natural?.worldYears ?? Math.max(0, (scene.worldDay - (seasons.spring.start - 1)) / daysPerYear)
  // 老木框随连续年历持续包浆变深，跨过第 60 年保持老木本色；藤条在每代归来（第 21、81… 年）平滑换新。
  const woodPatina = ease(years / 56)
  let canePatina, reCane
  if (years < 20) {
    canePatina = ease(years / 56)
    reCane = 0
  } else {
    const sinceRecane = (years - 20) % 60
    const freshIn = ease(sinceRecane / .06)
    const prevPatina = years < 80 ? ease(20 / 56) : 1
    canePatina = lerp(prevPatina, ease(sinceRecane / 56), freshIn)
    reCane = freshIn * (1 - ease((sinceRecane - .06) / 7))
  }
  const ink = mixColor('#292535', '#0a1325', dark)
  const wood = mixColor(mixColor('#763a20', '#482216', woodPatina * .72), '#291d25', dark)
  const agedCane = mixColor('#f2b956', '#b87c35', canePatina * .75)
  const cane = mixColor(mixColor(agedCane, '#ffe28e', reCane * .85), '#785442', dark)
  const rest = visit?.seated ?? 0
  // 椅背无人时，秋风或阵风会推着空摇椅轻轻晃两下，再慢慢阻尼停稳。
  const gust = (t * .16 + (scene.worldSeed ?? 0) % 7) % 1
  const emptyRock = !visit
    ? (Math.abs(breeze) * .055 + (scene.season === 'autumn' ? .05 : .022)) *
      Math.exp(-gust * 3.2) * Math.sin(gust * Math.PI * 6)
    : 0
  const sway = .05 * breeze * Math.sin(t * 2.2) + rest * .085 * Math.sin(t * 2) + emptyRock
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.globalAlpha *= 1 - .34 * fog - .21 * dark
  // 坐标跟随大柳树，石岸高十六。人物从树干背后走出来，摇椅只绕弧形底脚转动。
  c.translate(46, -16)
  c.beginPath()
  c.rect(-43, -80, 158, 90)
  c.clip()
  // 石板压住墙脚的草丛，让摇椅和孩子共用同一条落脚线。
  const edge = mixColor('#837965', '#243645', dark)
  line(c, edge, 8, -36, 4, 98, 4)
  line(c, mixColor('#ead7ac', '#60768a', dark), 5, -34, .5, 96, .5)
  for (let joint = 25; joint < 96; joint += 24) line(c, edge, 1, joint, -1, joint, 3)
  oval(c, 0, 0, 29, 3.2, '#231c2e6b')
  c.save()
  c.rotate(sway)
  line(c, wood, 6.5, -28, -47, -9, -15, 15, -15)
  line(c, cane, 3.7, -28, -47, -9, -15, 15, -15)
  line(c, wood, 3, -11, -15, -16, -4, 15, -5, 10, -15)
  c.beginPath()
  c.moveTo(-30, -9)
  c.quadraticCurveTo(-5, 5, 29, -8)
  stroke(c, wood, 5.6)
  stroke(c, cane, 2.5)
  toy(c, -27, -43, breeze * .36 - sway * 1.45, ink, true)
  if (visit) sitter(c, visit, t, ink)
  line(c, wood, 4.4, -15, -26, -5, -21, 15, -21, 13, -13)
  line(c, cane, 2, -15, -27, -5, -22, 15, -22, 13, -14)
  if (snow) {
    c.globalAlpha *= snow
    line(c, '#ebf8ff', 3.6, -27, -48, -17, -30)
    line(c, '#ebf8ff', 3, -4, -24, 14, -24)
  }
  c.restore()
  listener(c, visit, t, ink)
  c.restore()
}
