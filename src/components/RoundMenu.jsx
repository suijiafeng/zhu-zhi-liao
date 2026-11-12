import { useLayoutEffect, useState } from 'react'
import TagMenu from './TagMenu.jsx'

function isFullscreen() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement)
}

export default function RoundMenu({ gameRef, close, pause, exit, confirmExit }) {
  const [notice, setNotice] = useState('')
  const [switching, setSwitching] = useState(false)
  const [fullscreen, setFullscreen] = useState(isFullscreen)

  function failed() {
    setSwitching(false)
    setNotice('全屏切换失败，请重试')
  }

  // 只在本次菜单发起的切换成功后恢复。系统退出全屏时只更新按钮。
  useLayoutEffect(() => {
    const sync = () => {
      const active = isFullscreen()
      setFullscreen(active)
      if (switching && active !== fullscreen) {
        setSwitching(false)
        close()
      }
    }
    const prefix = 'fullscreenEnabled' in document ? '' : 'webkit'
    document.addEventListener(prefix + 'fullscreenchange', sync)
    document.addEventListener(prefix + 'fullscreenerror', failed)
    return () => {
      document.removeEventListener(prefix + 'fullscreenchange', sync)
      document.removeEventListener(prefix + 'fullscreenerror', failed)
    }
  }, [close, switching, fullscreen])

  async function toggleFullscreen() {
    const game = gameRef.current
    const toggle = fullscreen
      ? document.exitFullscreen || document.webkitExitFullscreen
      : game.requestFullscreen || game.webkitRequestFullscreen
    if (!toggle || (!fullscreen && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) === false)) {
      setNotice('当前浏览器不支持全屏')
      return
    }
    setSwitching(true)
    setNotice('')
    try {
      await toggle.call(fullscreen ? document : game)
    } catch {
      failed()
    }
  }

  const items = [
    { icon: fullscreen ? 'shrink' : 'fullscreen', label: fullscreen ? '退出全屏' : '全屏', onClick: toggleFullscreen, disabled: switching },
    { icon: 'pause', label: '暂停', onClick: pause, 'aria-haspopup': 'dialog' },
    { icon: 'exit', label: '退出', onClick: exit, 'aria-haspopup': confirmExit ? 'dialog' : undefined },
  ]
  return (
    <TagMenu className="round-menu" label="对局菜单" close={close} items={items}>
      {notice && <p className="menu-notice" role="status">{notice}</p>}
    </TagMenu>
  )
}
