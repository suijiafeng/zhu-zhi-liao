export const currents = {
  lake:   { drift: 2, speed: .48, roughness: .42 },
  stream: { drift: 19, speed: 1.12, roughness: .75 },
  river:  { drift: 51, speed: 1.58, roughness: 1.24 },
  sea:    { drift: 11, speed: 1.26, roughness: 1.68 },
}

export function waterOptions(modId, weather) {
  if (Object.hasOwn(currents, modId)) return [modId]
  if (weather === 'fog') return ['lake', 'stream']
  if (['storm', 'thunderstorm', 'blizzard', 'hail', 'wind'].includes(weather)) return ['river', 'sea']
  return ['lake', 'stream', 'river']
}

// 船走远侧的缓水道，给鸭群、涉水的白鹭和衔泥的燕子让路。
export function boatOptions(s, mod) {
  const empty = { id: null, weight: 4 }
  if (!['stream', 'lake'].includes(s.waterId) || s.windStrength > .42 ||
    !['clear', 'cloudy', 'overcast', 'rain'].includes(s.weather) || s.hour < 6 || s.hour > 21 ||
    s.temperature <= 0 || s.waterside === 'shoreIce' || ['ducks', 'egret', 'swallow'].includes(s.life)) return [empty]
  return [empty, { id: 'sampan', weight: mod.id === 'lake' ? 9 : 2 }]
}

// 水道切换只改变水的流速与起伏，波峰位置由画布连续累积。
export function currentBetween(fromId, toId, mix) {
  const from = currents[fromId], to = currents[toId]
  if (from === to || mix === 0) return from
  if (mix === 1) return to
  const blend = key => from[key] + (to[key] - from[key]) * mix
  return { drift: blend('drift'), speed: blend('speed'), roughness: blend('roughness') }
}
