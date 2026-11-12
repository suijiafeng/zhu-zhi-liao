import { useLayoutEffect, useRef } from 'react'
import { Icon, LineIcon } from './Icon.jsx'
import './tagMenu.css'

export function Dialog({ className, label, close, children }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog ref={ref} className={className} aria-label={label}
      onCancel={e => { e.preventDefault(); close() }} onClick={e => {
        if (e.target !== ref.current) return
        const r = ref.current.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
      }}>
      {children}
    </dialog>
  )
}

export function MenuButton({ buttonRef, open, onClick }) {
  return (
    <button ref={buttonRef} type="button" className="menu-toggle" aria-label="菜单" aria-haspopup="dialog"
      aria-expanded={open} onClick={onClick}>
      <LineIcon name="menu"/>
    </button>
  )
}

export default function TagMenu({ className, label, close, items, notice, children }) {
  return (
    <Dialog className={`tag-menu ${className}`} label={label} close={close}>
      <button type="button" className="menu-close" aria-label="关闭菜单" onClick={close}><Icon name="close"/></button>
      <div className="menu-tags">
        {items.map(({ icon, label, ...props }, index) => (
          <button key={label} type="button" style={{ '--idx': index }} {...props}>
            <i className="bead" aria-hidden="true"/>
            {typeof icon === 'string' ? <LineIcon name={icon}/> : icon}
            {label}
            {props['aria-pressed'] != null && <span aria-hidden="true">{props['aria-pressed'] ? '开' : '关'}</span>}
          </button>
        ))}
        <div className="menu-tail" aria-hidden="true">
          <i className="bead"/>
          <svg viewBox="0 0 42 36" fill="currentColor">
            <path d="M18 1Q18 22 2 28Q5 11 18 1M18 1Q26 19 40 19Q35 6 18 1M18 1Q16 23 25 35Q30 19 18 1"/>
          </svg>
        </div>
      </div>
      {notice && <p className="menu-notice" role="status">{notice}</p>}
      {children}
    </Dialog>
  )
}
