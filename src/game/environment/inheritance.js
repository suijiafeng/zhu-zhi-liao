import { daysPerYear, seasons } from './seasons.js'
import { ease } from './time.js'

function handAt(age) {
  const grown = ease(age / 14)
  const old = ease((age - 32) / 23)
  return {
    age, grown, old,
    size: .75 + .25 * grown - .045 * old,
    bracelet: 1 - ease((age - 7) / 7),
  }
}

// 和右岸提竹篓的人同岁。用春初算整年，交接时只有人的年纪归零。
export function inheritanceAt(worldDay) {
  const years = Math.max(0, (worldDay - (seasons.spring.start - 1)) / daysPerYear)
  const generation = Math.floor(years / 60)
  const age = years - generation * 60
  const owner = { years, generation, ...handAt(age) }
  // 岁末先向柄端挪手，小手握稳后两人停一会儿。开春时才放开。
  const day = (age > 30 ? age - 60 : age) * daysPerYear
  if (years > 30 && day > -14 && day < 14) {
    owner.handover = {
      elder: handAt(60), child: handAt(0),
      offer: ease((day + 14) / 7), take: ease((day + 9) / 6),
      release: ease((day - 3) / 6), settle: ease((day - 7) / 7),
    }
  }
  return owner
}

// 开局沿用交接到一半的姿势。小手已经搭上才继续接竿，不推进水乡年历。
export function openingGrip(owner, tick, reducedMotion) {
  const pass = owner?.handover
  if (!pass?.take) return null
  const take = pass.take + (1 - pass.take) * ease(tick / 18)
  const release = pass.release + (1 - pass.release) * ease((tick - 22) / 34)
  const settle = pass.settle + (1 - pass.settle) * ease((tick - 40) / 32)
  const above = reducedMotion ? 0 : -150 * (1 - settle)
  const below = reducedMotion ? 185 : 95 * pass.offer + 76 * release
  if (take < 1) return { main: pass.elder, reach: below, other: pass.child, offset: above, alpha: take }
  return { main: pass.child, reach: above, other: pass.elder, offset: below, alpha: 1 - release }
}
