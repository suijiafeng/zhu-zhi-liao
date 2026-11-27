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
    let angle = 0

    function resize() {
      const { clientWidth: w, clientHeight: h } = host
      if (!w || !h) return
      const { narrow, x, y, dx, dy } = homeGrip(w, h)
      if (portrait.current.narrow !== narrow) {
        portrait.current.narrow = narrow
        portrait.current.paint?.(portrait.current.owner)
      }
      const tilt = Math.atan2(dx, dy) - GRIP_ANGLE
      const scale = Math.hypot(dx, dy) / GRIP_LENGTH
      // 仅镜像握竿原画，竹蝉、拟声字和触控都用屏幕坐标。
      wand.style.transform = `translate(${x}px,${y}px) scale(${-scale},${scale}) rotate(${tilt}rad) translate(${-KNOT.x}px,${-KNOT.y}px)`

      // 线和竹蝉绕同一个竿梢转，拖动中也不会拉长棉线或越过竿梢。
      length = h * (narrow ? .185 : .2)
      const width = Math.min(.31 * w, .195 * h, 225)
      // 左侧给翅膀和流苏留空，右侧避免蝉头碰到竹竿。
      leftLimit = -Math.asin(clamp((x - width * .72) / length, 0, .87))
      rightLimit = Math.max(0, Math.atan2(dx, dy) - Math.atan2(width * .4, length))
      pendulum.style.setProperty('--knot-x', x + 'px')
      pendulum.style.setProperty('--knot-y', y + 'px')
      Object.assign(pendulum.style, { width: width + 'px', height: length + 'px' })
    }

    function turn(next) {
      angle = next
      pendulum.style.transform = `rotate(${-angle}rad)`
    }
    swing.current = {
      hold() {
        cancelAnimationFrame(frame)
        // 收到题字下后，拖动仍按屏幕上的实际线长计算角度。
        dragLength = length * (parseFloat(getComputedStyle(pendulum).scale) || 1)
        return angle
      },
      pull(from, dx, dy) {
        const x = dragLength * Math.sin(from) + dx
        const y = dragLength * Math.cos(from) + dy
        turn(clamp(Math.atan2(x, Math.max(dragLength * .3, y)), leftLimit, rightLimit))
      },
      release() {
        cancelAnimationFrame(frame)
        const initial = angle
        const start = performance.now()
        function settle(now) {
          const t = (now - start) / 1000
          if (motion.matches || t >= 2.6) return turn(0)
          // 阻尼摆从松手角度回落，轻点时给一个很小的初速度。
          const kick = Math.abs(initial) < .01 ? -.12 : initial * .32
          turn(Math.exp(-2.25 * t) * (initial * Math.cos(7 * t) + kick * Math.sin(7 * t)))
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
