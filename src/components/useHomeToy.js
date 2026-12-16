import { useLayoutEffect, useRef } from 'react'
import { GRIP_ANGLE, GRIP_LENGTH, homeGrip, KNOT } from '../game/grip.js'
import { clamp } from '../game/utils.js'

export function useHomeToy(portrait) {
  const stage = useRef(null)
  const swing = useRef(null)

  useLayoutEffect(() => {
    const host = stage.current
    const wand = host.querySelector('.wand')
    const pendulum = host.querySelector('.pendulum')
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let length, dragLength, leftLimit, rightLimit, frame
    let scale, tilt, startPull
    let angle = 0, pull = 0

    function resize() {
      const { clientWidth: w, clientHeight: h } = host
      if (!w || !h) return
      const { narrow, x, y, dx, dy } = homeGrip(w, h)
      if (portrait.current.narrow !== narrow) {
        portrait.current.narrow = narrow
        portrait.current.paint?.(portrait.current.owner)
      }
      tilt = Math.atan2(dx, dy) - GRIP_ANGLE
      scale = Math.hypot(dx, dy) / GRIP_LENGTH
      // 让原画和棉线共用线结作支点，转腕和静候时都不会甩开绳头。
      wand.style.transformOrigin = `${KNOT.x}px ${KNOT.y}px`
      wand.style.left = x - KNOT.x + 'px'
      wand.style.top = y - KNOT.y + 'px'

      // 线和竹蝉绕同一个竿梢转，拖动中也不会拉长棉线或越过竿梢。
      length = h * (narrow ? .185 : .2)
      const width = Math.min(.31 * w, .195 * h, 225)
      // 左侧给翅膀和流苏留空，右侧避免蝉头碰到竹竿。
      leftLimit = -Math.asin(clamp((x - width * .72) / length, 0, .87))
      rightLimit = Math.max(0, Math.atan2(dx, dy) - Math.atan2(width * .4, length))
      pendulum.style.setProperty('--knot-x', x + 'px')
      pendulum.style.setProperty('--knot-y', y + 'px')
      Object.assign(pendulum.style, { width: width + 'px', height: length + 'px' })
      turn(angle, pull)
    }

    function turn(next, tension) {
      angle = next
      pull = tension
      // 横向牵线时稍稍转腕，顺着线向下拉时，手和竿梢一起让出一小段。
      const wrist = .06 * Math.tanh(1.7 * angle)
      host.style.setProperty('--pull-y', length * .08 * pull + 'px')
      wand.style.transform = `scale(${-scale},${scale}) rotate(${tilt + wrist}rad)`
      pendulum.style.transform = `translateY(var(--pull-y)) rotate(${-angle}rad)`
    }
    swing.current = {
      hold() {
        cancelAnimationFrame(frame)
        startPull = pull
        // 收到题字下后，拖动仍按屏幕上的实际线长计算角度。
        dragLength = length * (parseFloat(getComputedStyle(pendulum).scale) || 1)
        return angle
      },
      pull(from, dx, dy) {
        const x = dragLength * Math.sin(from) + dx
        const y = Math.max(dragLength * .3, dragLength * Math.cos(from) + dy)
        const next = Math.atan2(x, y)
        const stretch = Math.hypot(x, y) / dragLength - 1
        turn(clamp(next, leftLimit, rightLimit), clamp(startPull + stretch, -.55, 1))
      },
      release() {
        cancelAnimationFrame(frame)
        const initial = angle, tension = pull
        // 轻点时给一个小初速度，垂直拉线松手时只收腕。
        const kick = Math.abs(initial) < .01 && Math.abs(tension) < .01 ? -.12 : initial * .32
        const start = performance.now()
        function settle(now) {
          const t = (now - start) / 1000
          if (motion.matches || t >= 2.6) return turn(0, 0)
          const next = Math.exp(-2.25 * t) * (initial * Math.cos(7 * t) + kick * Math.sin(7 * t))
          const recoil = tension * Math.exp(-8 * t) * (Math.cos(10 * t) + .8 * Math.sin(10 * t))
          turn(next, recoil)
          frame = requestAnimationFrame(settle)
        }
        settle(start)
      },
    }
    resize()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null
    observer?.observe(host)
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      swing.current = null
    }
  }, [portrait])
  return [stage, swing]
}
