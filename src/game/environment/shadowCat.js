import { ease } from './time.js'
import { isSevereWeather } from './weather.js'

const circle = 2 * Math.PI

// 用物理步长累计转过的角度，绘制和转屏都不推进剧情。扑空后留两秒看肉垫。
export function followShadow(game, spinning) {
  const r = game.reactions
  if (!game.leisure || isSevereWeather(game.environment.weather)) return
  if (!r.chase && spinning) r.chase = { turns: 0, rest: 0, after: 0, side: game.direction }
  const chase = r.chase
  if (!chase) return
  if (chase.turns < 3) {
    if (!spinning) {
      if (++chase.rest >= 30) r.chase = null
      return
    }
    chase.rest = 0
    chase.turns = Math.min(3, chase.turns + game.speed / circle)
  } else if (++chase.after > 16 * 60) {
    r.chase = null
  }
}

export function shadowPose(chase, reduced) {
  if (!chase || chase.after >= 180) return
  const { turns, after, rest, side } = chase
  const press = ease((turns - 2.49) / .51)
  const ready = ease((turns - 1) * 2) * (1 - press)
  const look = ease((after - 22) / 17)
  const paw = time => ease((after - time) / 14) * ease((time + 48 - after) / 12)
  const angle = (turns + ease((after - 4) / 36) * .5) * circle
  const travel = reduced ? 0 : 1
  return {
    alpha: ease(turns / .45) * ease(1 - rest / 30) * ease((180 - after) / 26),
    x: 26 - 64 * ease(1 - turns / 1.33) + 42 * press - travel * 80 * ease((after - 132) / 43),
    y: -travel * 55 * press * (1 - press),
    watch: travel * Math.sin(turns * circle) * (1 - ready) * (1 - press),
    wiggle: travel * ready * Math.sin(4 * Math.PI * turns),
    crouch: ready + press * (1 - look),
    reach: press * (1 - look),
    first: paw(38), second: paw(86),
    retreat: ease((after - 130) / 16),
    shadowX: 102 + travel * side * 24 * Math.sin(angle),
    shadowY: -6 - (reduced ? 15 : 31) * (1 - Math.cos(angle)),
    shadowAlpha: ease((59 - after) / 27),
    onPaws: after > 1 && after < 21,
  }
}
