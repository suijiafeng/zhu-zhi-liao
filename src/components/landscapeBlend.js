import { createContext } from 'react'

// 对局和首页会挂载不同的画布。只交接刚刚看到的一帧，不让旧时钟继续写存档。
export const LandscapeFrame = createContext(null)

export function captureLandscape(canvas, cover) {
  if (!canvas.width || !canvas.height) return null
  const frame = document.createElement('canvas')
  frame.width = canvas.width
  frame.height = canvas.height
  const ctx = frame.getContext('2d', { alpha: false })
  if (!ctx) return null
  ctx.drawImage(canvas, 0, 0)
  // 转场未结束又点了返回，从眼下的混合画面继续，避免先闪到上一张底图。
  const previous = cover.firstElementChild
  if (previous) {
    ctx.globalAlpha = Number(getComputedStyle(previous).opacity)
    ctx.drawImage(previous, 0, 0, frame.width, frame.height)
    previous.remove()
  }
  return frame
}

export function dissolveLandscape(cover, frame) {
  if (!frame) return
  frame.onanimationend = frame.onanimationcancel = () => frame.remove()
  cover.replaceChildren(frame)
}
