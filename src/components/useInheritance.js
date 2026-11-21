import { useLayoutEffect } from 'react'
import { paintGrip } from '../game/draw/gripPortrait.js'
import wand from '../assets/hand.webp'

// 画布沿用原画坐标和握竿变换，拖动、转屏都不重置年龄。
export function useInheritance(stage, portrait) {
  useLayoutEffect(() => {
    const hand = stage.current.querySelector('.wand').getContext('2d')
    const image = new Image()
    const current = portrait.current
    let last
    function paint(owner) {
      if (!owner || !hand || !image.naturalWidth) return
      // 几个月才相差一像素，静止时只用已经画好的纹理。
      const step = Math.round(owner.grown * 140) + Math.round(owner.old * 80) + (current.narrow ? 300 : 0)
      if (last === step) return
      last = step
      hand.clearRect(0, 0, hand.canvas.width, hand.canvas.height)
      paintGrip(hand, image, owner, current.narrow)
    }
    current.paint = paint
    image.onload = () => paint(current.owner)
    image.src = wand
    return () => {
      image.onload = null
      delete current.paint
    }
  }, [stage, portrait])
}
