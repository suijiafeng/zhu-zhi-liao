import { clamp } from '../utils.js'
import { followShadow } from './shadowCat.js'

// 所有反应跟随游戏的固定步长。渲染只读这些值，暂停或缩放时不用重新触发。
export function newReactions() {
  return {
    idle: 0, start: 0, steady: 0, scare: 0, stop: 0,
    spinning: false, fast: false, flying: false, broken: false,
    song: 0, replyCooldown: 0,
  }
}

export function stepReactions(S) {
  const r = S.reactions
  const flying = S.flight > 0
  const broken = S.broken > 0
  const audible = !S.pinched && !flying && !broken
  // 用两个阈值区分起转与停转，防止在阈值附近频繁惊动动物。
  const spinning = audible && S.speed >= (r.spinning ? .065 : .11)
  followShadow(S, spinning)
  const fast = spinning && S.speed >= (r.fast ? .26 : .34)
  const startled = (fast && !r.fast) || (flying && !r.flying) || (broken && !r.broken)
  const stopped = r.spinning && !spinning && !flying && !broken
  r.idle = S.ptrActive || S.pinched || flying || broken || S.speed > .02 ? 0 : r.idle + 1 / 60
  r.start = spinning && !r.spinning ? 1 : Math.max(0, r.start - 1 / 45)
  r.scare = startled ? 1 : Math.max(0, r.scare - 1 / 96)
  r.stop = startled || spinning ? 0 : stopped ? 1 : Math.max(0, r.stop - 1 / 108)
  const smooth = spinning && !fast && S.speed >= .12 && S.speed <= .31
  r.steady = clamp(r.steady + (smooth ? 1 / 96 : -1 / 45), 0, 1)
  r.replyCooldown = Math.max(0, r.replyCooldown - 1)
  // 闲甩有自己的对唱，挑战局只在温暖安静、没有事件提示的间隙回应。
  const { temperature, rain, hail } = S.environment
  const reply = stopped && !S.pinched && r.song >= 90 && !r.replyCooldown && !S.leisure && !S.practice &&
    !S.event && !S.fever && temperature >= 20 && !rain && !hail
  if (reply) r.replyCooldown = 600
  r.song = spinning ? r.song + 1 : 0
  r.spinning = spinning
  r.fast = fast
  r.flying = flying
  r.broken = broken
  return reply
}

export function reactionLevels(game, t) {
  const r = game?.reactions
  if (!r) return { idle: t, start: 0, steady: 0, scare: 0, stop: 0, flying: false }
  return {
    idle: r.idle, start: r.start, steady: r.steady, scare: r.scare, stop: r.stop,
    flying: game.flight > 0,
  }
}
