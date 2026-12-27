import { useEffect, useRef } from 'react'
import { drawCicada } from '../game/draw/cicada.js'

// A still life made from the same bamboo whistle you pick up in the game.
export default function ToyPortrait() {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    function paint() {
      const width = el.getBoundingClientRect().width
      if (!width) return
      const ratio = Math.min(devicePixelRatio || 1, 3)
      el.width = Math.round(width * ratio)
      el.height = Math.round(el.width * 315 / 500)
      const c = el.getContext('2d')
      if (!c) return
      c.scale(el.width / 500, el.height / 315)

      // The slack thread crosses the paper in a single loose loop.
      function thread(offset, stroke, lineWidth) {
        c.save(); c.translate(0, offset); c.lineWidth = lineWidth; c.strokeStyle = stroke
        c.lineCap = 'round'; c.beginPath(); c.moveTo(124, 158)
        c.bezierCurveTo(116, 180, 76, 206, 50, 190)
        c.bezierCurveTo(16, 168, 65, 133, 91, 171)
        c.bezierCurveTo(121, 217, 171, 259, 230, 240)
        c.bezierCurveTo(286, 223, 291, 167, 313, 140); c.stroke(); c.restore()
      }
      thread(3,'rgba(76,59,39,.12)',3); thread(0,'#826748',2)
      c.save(); c.setLineDash([1,4]); thread(-.5,'#c4a87d',1.35); c.restore()

      // Rosin at the tip, nodes and fibres in the handle, no decorative UI.
      c.save(); c.translate(125,155); c.rotate(.52)
      const wood = c.createLinearGradient(-5,0,6,0)
      wood.addColorStop(0,'#8a7048'); wood.addColorStop(.27,'#d8b67e')
      wood.addColorStop(.5,'#edcf97'); wood.addColorStop(.85,'#b2915c'); wood.addColorStop(1,'#80643e')
      c.fillStyle=wood; c.shadowColor='rgba(81,55,30,.19)'; c.shadowBlur=4; c.shadowOffsetY=3
      c.beginPath(); c.roundRect(-5,-14,11,148,4); c.fill(); c.shadowColor='transparent'
      c.fillStyle='#c99953';c.fillRect(-4.4,-12,9.7,12)
      for (const y of [-1,4,52,120]) {
        c.beginPath();c.moveTo(-5,y);c.quadraticCurveTo(0,y+1.7,5,y+.25)
        c.strokeStyle=y<5?'#806042':'#9c7b51'; c.lineWidth=y<5?1.8:1.05;c.stroke()
      }
      c.restore()
      drawCicada(c,{speed:0,flight:0,tick:0},325,137,.54,1,{scale:4.05,pitch:.98,depth:.4})
    }
    paint()
    const ro = new ResizeObserver(paint); ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return <canvas ref={ref} className="toy-portrait" aria-hidden="true" />
}
