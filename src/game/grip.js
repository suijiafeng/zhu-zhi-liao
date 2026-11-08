// 握竿原画上的红线结和掌心。首页用整张图，对局只取握柄下半段。
export const KNOT = { x: 833, y: 108 }
export const GRIP = { x: 490, y: 940 }
export const GRIP_ANGLE = Math.atan2(KNOT.x - GRIP.x, GRIP.y - KNOT.y)
export const GRIP_LENGTH = Math.hypot(KNOT.x - GRIP.x, GRIP.y - KNOT.y)
