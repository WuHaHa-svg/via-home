import { forwardRef, useState } from 'react'
import type { AnchorHTMLAttributes } from 'react'
import { ICON_APIS } from '../config'
import type { Link } from '../config'

interface Props extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  link: Link
  mode: string
}

const SiteTile = forwardRef<HTMLAnchorElement, Props>(function SiteTile(
  { link, mode, className = '', onContextMenu, ...rest },
  ref
) {
  /* 0/1 = 依次尝试 favicon 源，>= ICON_APIS.length = 回退到名字首字 */
  const [stage, setStage] = useState(0)

  let host = ''
  try {
    host = new URL(link.url).hostname
  } catch {
    host = ''
  }

  const firstChar = (link.name || '?').charAt(0)
  const showText = mode === 'text' || !host || stage >= ICON_APIS.length
  const iconSrc = stage < ICON_APIS.length && host ? ICON_APIS[stage](host) : ''

  function onIconError() {
    setStage((s) => Math.min(s + 1, ICON_APIS.length))
  }

  return (
    <a
      {...rest}
      ref={ref}
      className={'tile glass' + (className ? ' ' + className : '')}
      href={link.url}
      data-name={link.name}
      data-url={link.url}
      onContextMenu={(e) => {
        e.preventDefault()
        onContextMenu?.(e)
      }}
    >
      <span className={mode === 'icon' ? 'mark bare' : 'mark'}>
        {showText ? firstChar : <img src={iconSrc} alt="" onError={onIconError} />}
      </span>
      <span className="label">{link.name}</span>
    </a>
  )
})

export default SiteTile
