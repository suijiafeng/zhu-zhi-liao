export const rand = (a, b) => a + Math.random() * (b - a)
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// 画面与氛围特效使用独立序列，避免影响节奏区和彩头事件的抽取。
export function visualRand(S, a, b) {
  S.visualSeed = (Math.imul(S.visualSeed ?? 0x726564, 1664525) + 1013904223) >>> 0
  return a + (b - a) * S.visualSeed / 4294967296
}
