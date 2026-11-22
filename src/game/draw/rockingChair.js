import { chairVisit } from '../environment/rockingChair.js'
import { ease } from '../environment/time.js'
import { mixColor } from './color.js'
import { line, oval, stroke } from './ink.js'

function toy(c, x, y, swing, ink, worn) {
  c.save()
  c.translate(x, y)
  c.rotate(swing)
  line(c, worn ? '#97503e' : '#d02f20', 1.6, 0, 0, 0, 12)
  oval(c, -2, 11, 5.6, 2.1, '#d9efdc', .53, ink)
  oval(c, 0, 15, 6, 3.8, worn ? '#b98944' : '#ffb433', 0, ink)
  line(c, '#ae3123', 1.8, -4, 14, -4, 17, -8, 19)
  oval(c, 3, 14, 1, 1.2, ink)
  c.restore()
}

// 红衣孩子先站住，才把手里的小竹竿举起来。老人抬头时，玩具刚好荡到眼前。
function listener(c, visit, t, ink) {
  const p = visit.progress
  const here = ease((p - .31) / .19) * ease((.83 - p) / .15)
  if (!here) return
  const lift = ease((p - .45) / .09) * ease((.73 - p) / .1)
  c.save()
  c.globalAlpha *= ease(here * 2.5)
  c.translate(39 + (1 - here) * 49, -1)
  const step = Math.sin(here * Math.PI * 4) * 5
  for (const d of [-1, 1]) line(c, ink, 4, 0, -14, (3 + step) * d, -2)
  oval(c, 0, -18, 7, 9, '#cc4528', -.15, ink)
  oval(c, -2, -30, 7.4, 7.4, '#ffc38a', 0, ink)
  oval(c, -1, -33, 8, 5, ink, .29)
  oval(c, 5, -37, 3.8, 3.8, ink)
  oval(c, -6, -29, 1.2, 1.3, ink)
  const wrist = -17 - lift * 6
  const top = wrist - 16 - lift * 17
  line(c, '#ffb87d', 4, 0, -20, -9, wrist)
  line(c, '#713620', 2.6, -9, wrist, -18, top)
  line(c, '#ffd66a', 1.2, -10, wrist, -19, top)
  toy(c, -18, top, .8 * Math.sin(t * 4) * lift, ink, false)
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
  const visit = chairVisit(scene)
  const { darkness: dark, fog = 0 } = scene
  const ink = mixColor('#292535', '#0a1325', dark)
  const wood = mixColor('#763a20', '#291d25', dark)
  const cane = mixColor('#f2b956', '#785442', dark)
  const rest = visit?.seated ?? 0
  const sway = .05 * breeze * Math.sin(t * 2.2) + rest * .085 * Math.sin(t * 2)
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.globalAlpha *= 1 - .34 * fog - .21 * dark
  // 坐标跟随大柳树，石岸高十六。人物从树干背后走出来，摇椅只绕弧形底脚转动。
  c.translate(46, -16)
  c.beginPath()
  c.rect(-43, -80, 158, 90)
  c.clip()
  // 石板压住墙脚的草丛，让摇椅和孩子共用同一条落脚线。
  line(c, mixColor('#837965', '#243645', dark), 8, -36, 4, 54, 4)
  line(c, mixColor('#ead7ac', '#60768a', dark), 5, -34, .5, 52, .5)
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
  toy(c, -27, -43, breeze * .36 - sway, ink, true)
  if (visit) sitter(c, visit, t, ink)
  line(c, wood, 4.4, -15, -26, -5, -21, 15, -21, 13, -13)
  line(c, cane, 2, -15, -27, -5, -22, 15, -22, 13, -14)
  if (snow) {
    c.globalAlpha *= snow
    line(c, '#ebf8ff', 3.6, -27, -48, -17, -30)
    line(c, '#ebf8ff', 3, -4, -24, 14, -24)
  }
  c.restore()
  if (visit?.child) listener(c, visit, t, ink)
  c.restore()
}
