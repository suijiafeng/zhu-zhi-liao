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
