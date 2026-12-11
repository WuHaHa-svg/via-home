import { forwardRef, useEffect, useState } from 'react'
import type { HTMLAttributes, KeyboardEvent, MouseEvent } from 'react'
import { ICON_APIS } from '../config'
import type { Link } from '../config'

interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  link: Link
  mode: string
}

const SiteTile = forwardRef<HTMLDivElement, Props>(function SiteTile(
  { link, mode, className = '', onClick, onKeyDown, onContextMenu, ...rest },
  ref
) {
  /* 0/1 = 依次尝试 favicon 源，>= ICON_APIS.length = 回退到名字首字 */
  const [stage, setStage] = useState(0)
  const [loadedSrc, setLoadedSrc] = useState('')

  let host = ''
  try {
    host = new URL(link.url).hostname
  } catch {
    host = ''
  }

  const canLoadIcon = mode === 'icon' && !!host && stage < ICON_APIS.length
  const iconSrc = canLoadIcon ? ICON_APIS[stage](host) : ''
  const showText = !canLoadIcon || !loadedSrc
  const firstChar = (link.name || '?').charAt(0)

  /* 背景图无法监听 onError，先用 Image 预加载确认可用，再写进背景 */
  useEffect(() => {
    setLoadedSrc('')
    if (!iconSrc) return
    const probe = new Image()
    probe.onload = () => setLoadedSrc(iconSrc)
    probe.onerror = () => setStage((s) => Math.min(s + 1, ICON_APIS.length))
    probe.src = iconSrc
    return () => {
      probe.onload = null
      probe.onerror = null
    }
  }, [iconSrc])

  function handleClick(e: MouseEvent<HTMLDivElement>) {
    onClick?.(e)
    if (!e.defaultPrevented) window.location.href = link.url
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(e)
    if (!e.defaultPrevented && e.key === 'Enter') window.location.href = link.url
  }

  return (
    <div
      {...rest}
      ref={ref}
      className={'tile glass' + (className ? ' ' + className : '')}
      data-name={link.name}
      data-url={link.url}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onContextMenu={(e) => {
        e.preventDefault()
        onContextMenu?.(e)
      }}
    >
      <span className={mode === 'icon' ? 'mark bare' : 'mark'}>
        {showText ? firstChar : (
          <span
            className="icon-bg"
            aria-hidden="true"
            style={{ backgroundImage: 'url("' + loadedSrc + '")' }}
          />
        )}
      </span>
      <span className="label">{link.name}</span>
    </div>
  )
})

export default SiteTile
