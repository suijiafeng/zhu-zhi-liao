// 场景调色统一使用 #RRGGBB，端点直接复用原色。
export function mixColor(from, to, amount) {
  if (from === to || amount <= 0) return from
  if (amount >= 1) return to
  const a = parseInt(from.slice(1), 16)
  const b = parseInt(to.slice(1), 16)
  let rgb = 0
  for (let shift = 0; shift <= 16; shift += 8) {
    const start = (a >> shift) & 255
    const end = (b >> shift) & 255
    rgb |= Math.round(start + (end - start) * amount) << shift
  }
  return '#' + rgb.toString(16).padStart(6, '0')
}

export function mixPalette(from, to, amount) {
  if (from === to || amount <= 0) return from
  if (amount >= 1) return to
  return from.map((color, i) => mixColor(color, to[i], amount))
}
