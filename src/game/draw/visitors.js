import { DUET_TARGET_TICKS } from '../constants.js'
import { isScaringCat } from '../physics.js'
import { clamp } from '../utils.js'
import { roundRect } from './paths.js'
import { isNightScene } from './lighting.js'

export function drawEventNPC(ctx, S) {
  const ev = S.event
  if (!ev) return

  if (ev.type === 'nap') {
    const x = ev.x
    const y = 150
    ctx.strokeStyle = '#8a6a3c'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y + 22, 20, 0.2, Math.PI - 0.2)
    ctx.stroke()
    ctx.fillStyle = '#6b6b6b'
    ctx.beginPath()
    ctx.arc(x, y, 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#eee'
    ctx.fillRect(x - 8, y + 4, 16, 3)
    ctx.fillStyle = '#5b7fa6'
    roundRect(ctx, x - 12, y + 10, 24, 20, 4)
    ctx.fill()
    const noisy = S.speed > 0.1 && !S.pinched
    ctx.font = 'bold 16px sans-serif'
    ctx.textAlign = 'center'
    if (noisy) {
      ctx.fillStyle = '#d9463e'
      ctx.fillText('!', x, y - 22 - Math.sin(S.tick * 0.3) * 3)
      ctx.fillStyle = 'rgba(0,0,0,0.2)'
      ctx.fillRect(x - 24, y - 44, 48, 6)
      ctx.fillStyle = '#d9463e'
      ctx.fillRect(x - 24, y - 44, 48 * (ev.warn / 60), 6)
    } else {
      ctx.fillStyle = '#5b7fa6'
      ctx.fillText('Zzz', x + 14, y - 18 - (S.tick % 60) * 0.2)
    }
    ctx.fillStyle = 'rgba(0,0,0,0.15)'
    ctx.fillRect(x - 24, y + 38, 48, 5)
    ctx.fillStyle = '#5aaa5a'
    ctx.fillRect(x - 24, y + 38, 48 * (ev.t / 240), 5)
  } else if (ev.type === 'duet') {
    const x = ev.x
    const y = 130
    ctx.fillStyle = '#8a6a3c'
    ctx.fillRect(x - 4, y + 10, 8, 40)
    ctx.fillStyle = '#5f8a4a'
    ctx.beginPath()
    ctx.arc(x, y, 26, 0, Math.PI * 2)
    ctx.arc(x - 18, y + 12, 18, 0, Math.PI * 2)
    ctx.arc(x + 18, y + 12, 18, 0, Math.PI * 2)
    ctx.fill()
    const pulse = ev.pulse > 0 ? 1 + ev.pulse * 0.02 : 1
    ctx.save()
    ctx.translate(x + 6, y - 2)
    ctx.scale(pulse, pulse)
    ctx.fillStyle = '#4a3a2a'
    ctx.beginPath()
    ctx.ellipse(0, 0, 8, 5, 0.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    if (ev.pulse > 12) {
      ctx.font = 'bold 15px sans-serif'
      ctx.fillStyle = '#7a5a2a'
      ctx.textAlign = 'center'
      ctx.fillText('哇~', x + 26, y - 12)
    }
    if (ev.stage === 'answer') {
      ctx.fillStyle = 'rgba(0,0,0,0.15)'
      ctx.fillRect(x - 26, y + 56, 52, 6)
      const progress = clamp(ev.good / DUET_TARGET_TICKS, 0, 1)
      ctx.fillStyle = progress === 1 ? '#5aaa5a' : '#f2b632'
      ctx.fillRect(x - 26, y + 56, 52 * progress, 6)
    }
  } else if (ev.type === 'gust') {
    const { cx, cy } = S.layout
    ctx.save()
    ctx.globalAlpha = 0.35 + (ev.active ? 0.25 : 0)
    ctx.strokeStyle = '#7a9ab8'
    ctx.lineWidth = 3
    for (let i = 0; i < 5; i++) {
      const y = cy - 80 + i * 36 + Math.sin(S.tick * 0.2 + i) * 8
      ctx.beginPath()
      ctx.moveTo(cx - 100, y)
      ctx.bezierCurveTo(cx - 40, y - 12, cx + 40, y + 12, cx + 100, y)
      ctx.stroke()
    }
    ctx.restore()
    ctx.font = '14px "PingFang SC", sans-serif'
    ctx.fillStyle = '#4a6a88'
    ctx.textAlign = 'center'
    ctx.fillText(ev.active ? '阵风！' : '风势渐弱', cx, cy - 150)
  } else if (ev.type === 'rosin') {
    ctx.fillStyle = ev.got ? '#f2b632' : 'rgba(242,182,50,0.9)'
    ctx.beginPath()
    ctx.arc(ev.x, ev.y, 10 + Math.sin(S.tick * 0.15) * 2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff6'
    ctx.beginPath()
    ctx.arc(ev.x - 3, ev.y - 3, 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = '12px "PingFang SC", sans-serif'
    ctx.fillStyle = '#8a6a2a'
    ctx.textAlign = 'center'
    ctx.fillText('松香', ev.x, ev.y + 24)
  } else if (ev.type === 'cat') {
    const { cy } = S.layout
    const x = ev.px
    const y = cy + 128
    const dirC = ev.fromLeft ? 1 : -1
    const bob = Math.sin(S.tick * 0.25) * (ev.stage === 'flee' ? 4 : 1.5)
    ctx.save()
    ctx.translate(x, y + bob)
    ctx.scale(dirC, 1)
    ctx.strokeStyle = '#4c4c56'
    ctx.lineWidth = 4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-16, -2)
    ctx.quadraticCurveTo(-30, -8 - Math.sin(S.tick * 0.15) * 6, -26, -20)
    ctx.stroke()
    ctx.fillStyle = '#565660'
    ctx.beginPath()
    ctx.ellipse(-4, -6, 16, 10, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(12, -14, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(6, -20)
    ctx.lineTo(8, -28)
    ctx.lineTo(12, -21)
    ctx.closePath()
    ctx.moveTo(14, -21)
    ctx.lineTo(18, -28)
    ctx.lineTo(19, -19)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#ffd76b'
    ctx.beginPath()
    ctx.ellipse(10, -14, 2.2, 3, 0, 0, Math.PI * 2)
    ctx.ellipse(16, -13, 2.2, 3, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#222'
    ctx.fillRect(9.4, -16.5, 1.4, 5)
    ctx.fillRect(15.4, -15.5, 1.4, 5)
    ctx.restore()
    const scaring = ev.stage === 'stalk' && isScaringCat(S)
    ctx.font = 'bold 15px sans-serif'
    ctx.textAlign = 'center'
    if (ev.stage === 'flee') ctx.fillText('逃', x - dirC * 18, y - 34)
    else if (scaring) ctx.fillText('！', x, y - 36 - Math.sin(S.tick * 0.4) * 2)
    if (ev.stage === 'stalk') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      ctx.fillRect(x - 22, y + 16, 44, 5)
      ctx.fillStyle = '#f2a232'
      ctx.fillRect(x - 22, y + 16, 44 * clamp(ev.scare / 80, 0, 1), 5)
    }
  } else if (ev.type === 'golden') {
    const { w } = S.layout
    const p = 1 - ev.t / 100
    const gx = ev.fromLeft ? -20 + p * (w + 40) : w + 20 - p * (w + 40)
    const gy = 96 + Math.sin(p * Math.PI) * 46
    const glow = ctx.createRadialGradient(gx, gy, 2, gx, gy, ev.caught ? 30 : 20)
    glow.addColorStop(0, `rgba(255,224,120,${ev.caught ? 0.5 : 0.9})`)
    glow.addColorStop(1, 'rgba(255,224,120,0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(gx, gy, ev.caught ? 30 : 20, 0, Math.PI * 2)
    ctx.fill()
    if (!ev.caught) {
      ctx.save()
      ctx.translate(gx, gy)
      ctx.rotate(Math.sin(S.tick * 0.5) * 0.3)
      ctx.fillStyle = '#ffd76b'
      ctx.beginPath()
      ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fff3c4'
      ctx.beginPath()
      ctx.ellipse(-(ev.fromLeft ? 1 : -1) * 10, 0, 5, 2.4, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    } else {
      ctx.font = 'bold 16px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#f2b632'
      ctx.fillText('金', gx, gy - 22)
    }
  }
}

export function drawLeisureEcho(ctx, S, W, H) {
  const life = S.leisure?.echo || 0
  if (!life) return
  const progress = 1 - life / 100
  const x = W * .76
  const y = Math.min(H * .28, 190)
  const opacity = Math.min(1, life / 25, progress * 10)
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = opacity * .8
  const dark = isNightScene(S.mod)
  ctx.lineCap = 'round'
  ctx.strokeStyle = dark ? '#c1b788' : '#8b7e50'
  ctx.lineWidth = 1.7
  ctx.beginPath()
  ctx.moveTo(-18, 13)
  ctx.quadraticCurveTo(6, 3, 25, -17)
  ctx.stroke()
  ctx.fillStyle = dark ? '#9eaf79' : '#688956'
  for (const [lx, ly, rot] of [[-7,3,-.6],[7,-3,.55],[16,-10,-.75]]) {
    ctx.save()
    ctx.translate(lx, ly)
    ctx.rotate(rot)
    ctx.beginPath()
    ctx.ellipse(0, -5, 3, 10, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = dark ? '#d7c5a0' : '#806b44'
  ctx.beginPath()
  ctx.ellipse(4, -10, 7, 3.6, -.45, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = dark ? '#c1cfa2' : '#6f925d'
  ctx.globalAlpha = opacity * .55 * (1 - progress)
  for (let i = 0; i < 2; i++) {
    ctx.beginPath()
    ctx.arc(4, -10, 8 + progress * 26 + i * 9, -Math.PI * .9, -.16)
    ctx.stroke()
  }
  ctx.globalAlpha = opacity
  ctx.font = '12px "PingFang SC", sans-serif'
  ctx.fillStyle = dark ? '#dccda4' : '#6b5836'
  ctx.textAlign = 'center'
  ctx.fillText('树梢回声', 4, 32)
  ctx.restore()
}
