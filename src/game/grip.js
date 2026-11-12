// 首页和对局共用同一张握竿原画，以及红线结和掌心确定的竿轴。
export const KNOT = { x: 833, y: 108 }
export const GRIP = { x: 490, y: 940 }
export const GRIP_ANGLE = Math.atan2(KNOT.x - GRIP.x, GRIP.y - KNOT.y)
export const GRIP_LENGTH = Math.hypot(KNOT.x - GRIP.x, GRIP.y - KNOT.y)
