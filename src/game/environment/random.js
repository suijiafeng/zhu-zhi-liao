// 从同一个观景种子按年份、日期或时段取值。重绘和调整窗口都不会消耗随机数。
export function seedFor(seed, index) {
  let x = seed + Math.imul(index + 1, 0x9e3779b9)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) >>> 0
}
