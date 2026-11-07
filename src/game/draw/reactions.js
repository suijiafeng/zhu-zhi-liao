import { rodPose } from '../rod.js'
import { reactionLevels } from '../environment/interactions.js'
import { flightPosition, toyPose } from './rope.js'

// 前景画布会避开手机安全区，背景铺满整个屏幕。先把两者换算到同一坐标系。
export function projectReactions(game, t, scene, view) {
  const levels = reactionLevels(game, t)
  const { w, h, shore } = scene
  if (!game?.layout) {
    return { ...levels, tipX: null, tipY: null, targetX: w / 2, targetY: shore / 2 }
  }
  const { cx, cy, w: width, h: height } = game.layout
  const scaleX = w / width
  const scaleY = h * (view?.height ?? 1) / height
  const top = h * (view?.top ?? 0)
  const { eye } = rodPose(game)
  const { center } = toyPose(game, game.flight ? flightPosition(game) : null)
  return {
    ...levels,
    tipX: (cx + eye.x) * scaleX, tipY: top + (cy + eye.y) * scaleY,
    targetX: (cx + center.x) * scaleX, targetY: top + (cy + center.y) * scaleY,
  }
}
