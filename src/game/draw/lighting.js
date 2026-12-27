// 有明确日景配色的彩头保留白天，普通演出使用夜市灯景。
export function isNightScene(mod) {
  return !!mod?.dark || !mod?.bg
}
