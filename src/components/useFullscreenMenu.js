import { useLayoutEffect, useRef, useState } from 'react'

function fullscreenElement() {
  return document.fullscreenElement ?? document.webkitFullscreenElement ?? null
}

export function useFullscreenMenu(close, targetRef) {
  const [fullscreen, setFullscreen] = useState(() => !!fullscreenElement())
  const [switching, setSwitching] = useState(false)
  const [notice, setNotice] = useState('')
  const pending = useRef(null)

  function failed() {
    if (!pending.current) return
    pending.current = null
    setSwitching(false)
    setNotice('全屏切换失败，请重试')
  }

  useLayoutEffect(() => {
    function sync() {
      const active = fullscreenElement()
      setFullscreen(!!active)
      setNotice('')
      // 只收起发起这次切换的菜单，系统退出全屏时只更新挂签。
      if (!pending.current) return
      if (pending.current.target !== active) return failed()
      pending.current = null
      setSwitching(false)
      close()
    }
    const prefix = document.documentElement.requestFullscreen ? '' : 'webkit'
    document.addEventListener(prefix + 'fullscreenchange', sync)
    document.addEventListener(prefix + 'fullscreenerror', failed)
    return () => {
      document.removeEventListener(prefix + 'fullscreenchange', sync)
      document.removeEventListener(prefix + 'fullscreenerror', failed)
    }
  }, [close])

  async function toggleFullscreen() {
    if (pending.current) return
    // 首页切换到对局会卸载原来的画面，用始终存在的根元素维持全屏。
    const element = targetRef ? targetRef.current : document.documentElement
    const exiting = !!fullscreenElement()
    const toggle = exiting
      ? document.exitFullscreen || document.webkitExitFullscreen
      : element?.requestFullscreen || element?.webkitRequestFullscreen
    if (!toggle || (!exiting && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled) === false)) {
      setNotice('当前浏览器不支持全屏')
      return
    }
    const request = { target: exiting ? null : element }
    pending.current = request
    setSwitching(true)
    setNotice('')
    try {
      await toggle.call(exiting ? document : element)
    } catch {
      if (pending.current === request) failed()
    }
  }

  const item = {
    icon: fullscreen ? 'shrink' : 'fullscreen', label: fullscreen ? '退出全屏' : '全屏',
    onClick: toggleFullscreen, disabled: switching,
  }
  return { item, notice }
}
