import { clamp } from '../utils.js'
import { villageScale } from './village.js'
import { lerp } from './ink.js'

// 用水面投影标定距离。对岸屋檐为 0，栈桥上的猫为 1，前景荷塘略近。
// 飞行时传入正下方水面的深度，振翅和升降本身不改变远近。
export function waterDepth({ shore, dock }, waterlineY) {
  return clamp((waterlineY - shore) / (dock.base - shore), 0, 1.2)
}

export function depthScale(scene, depth, near = scene.dock.nearScale ?? scene.dock.cat.size) {
  const { w, h = scene.shore + scene.dock.water } = scene
  return lerp(.15 * villageScale({ w, h }), near, depth)
}

// 首页的荷塘给「开始」按钮留白，叶片与停在上面的青蛙要一起缩放。
export function pondScale({ dock, quiet }) {
  return dock.pondScale * (quiet ? .62 : 1)
}

export function airFade({ fog = 0, darkness = 0, rain = 0 }, depth) {
  return 1 - clamp(1 - depth, 0, 1) * (.2 + .33 * fog + .12 * rain + .08 * darkness)
}
