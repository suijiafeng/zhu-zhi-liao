import TagMenu from './TagMenu.jsx'
import { useFullscreenMenu } from './useFullscreenMenu.js'

export default function RoundMenu({ gameRef, close, pause, exit, confirmExit }) {
  const { item, notice } = useFullscreenMenu(close, gameRef)
  const items = [
    item,
    { icon: 'pause', label: '暂停', onClick: pause, 'aria-haspopup': 'dialog' },
    { icon: 'exit', label: '退出', onClick: exit, 'aria-haspopup': confirmExit ? 'dialog' : undefined },
  ]
  return <TagMenu className="round-menu" label="对局菜单" close={close} items={items} notice={notice}/>
}
