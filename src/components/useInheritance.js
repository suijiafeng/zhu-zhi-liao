import { useLayoutEffect } from 'react'
import { paintGrip } from '../game/draw/gripPortrait.js'
import { paintKeepsake, drawKnot } from '../game/draw/keepsake.js'
import { keepsakeAt } from '../game/environment/keepsake.js'
import wand from '../assets/hand.webp'
import cicada from '../assets/cicada.webp'

function surface(host, selector, src) {
  const canvas = host.querySelector(selector)
  const ctx = canvas.getContext('2d')
  if (!ctx && src) canvas.style.background = `center / contain no-repeat url("${src}")`
  return ctx
}

// 画布沿用原画坐标和握竿变换，拖动、转屏都不重置年龄。
export function useInheritance(stage, portrait) {
  useLayoutEffect(() => {
    const hand = surface(stage.current, '.wand', wand)
    const toy = surface(stage.current, '.home-toy canvas', cicada)
    const tie = surface(stage.current, '.tether canvas')
    const image = new Image()
    const mascot = new Image()
    const current = portrait.current
    let last, lastMonth
    function paint(owner) {
      if (!owner) return
      const month = Math.floor(owner.years * 12)
      if (month !== lastMonth && mascot.naturalWidth) {
        lastMonth = month
        if (toy) {
          toy.clearRect(0, 0, toy.canvas.width, toy.canvas.height)
          paintKeepsake(toy, mascot, owner.years)
        }
        if (tie) {
          tie.clearRect(0, 0, 60, 60)
          tie.save()
          tie.setTransform(3, 0, 0, 3, 30, 30)
          drawKnot(tie, keepsakeAt(owner.years).knot)
          tie.restore()
        }
      }
      if (!hand || !image.naturalWidth) return
      // 几个月才相差一像素，静止时只用已经画好的纹理。
      const step = Math.round(owner.grown * 140) + Math.round(owner.old * 80) + (current.narrow ? 300 : 0)
      if (last === step && !owner.handover) return
      last = owner.handover ? null : step
      hand.clearRect(0, 0, hand.canvas.width, hand.canvas.height)
      paintGrip(hand, image, owner, current.narrow)
    }
    current.paint = paint
    image.onload = mascot.onload = () => paint(current.owner)
    mascot.fetchPriority = 'high'
    mascot.src = cicada
    image.src = wand
    return () => {
      image.onload = mascot.onload = null
      delete current.paint
    }
  }, [stage, portrait])
}
