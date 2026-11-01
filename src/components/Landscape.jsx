import summer from '../assets/summer.webp'
import summerPortrait from '../assets/summer-portrait.webp'
import evening from '../assets/night.webp'
import eveningPortrait from '../assets/night-portrait.webp'

export default function Landscape({ night = false, loadedRef }) {
  function setReady(img, ready) {
    if (loadedRef) loadedRef.current = ready
    img.hidden = !ready
  }

  return (
    <picture className="landscape-art" aria-hidden="true">
      <source media="(orientation: portrait)" srcSet={night ? eveningPortrait : summerPortrait} />
      <img alt="" draggable="false" fetchpriority="high" src={night ? evening : summer}
        onLoad={e => setReady(e.currentTarget, true)}
        onError={e => setReady(e.currentTarget, false)} />
    </picture>
  )
}
