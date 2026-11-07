import { catchBonus, catchStage } from '../flight.js'

export function baseHud(S) {
  const stage = catchStage(S)
  return {
    score: S.score,
    combo: S.combo,
    shield: S.shield,
    fever: S.fever > 0,
    feverSeconds: Math.ceil(S.fever / 60),
    charge: S.flyCharge,
    fly: S.flyCharge >= 100 && S.flight === 0 && S.broken === 0,
    catchStage: stage,
    catchBonus: catchBonus(S, stage),
  }
}
