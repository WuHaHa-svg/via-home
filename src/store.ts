import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_LINKS, KEYS } from './config'
import type { Link } from './config'

export interface HomeState {
  theme: string
  iconmode: string
  bg: string
  radius: number
  gap: number
  engine: string
  nolabel: boolean
  compact: boolean
  links: Link[]
}

function read(key: string, fallback: string): string {
  try {
    const v = localStorage.getItem(key)
    return v === null ? fallback : v
  } catch {
    return fallback
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* localStorage 不可用时静默忽略 */
  }
}

function readInt(key: string, fallback: number): number {
  const n = parseInt(read(key, String(fallback)), 10)
  return Number.isNaN(n) ? fallback : n
}

function loadLinks(): Link[] {
  const raw = read(KEYS.links, '')
  if (raw) {
    try {
      return JSON.parse(raw) as Link[]
    } catch {
      /* 落到默认列表 */
    }
  }
  return DEFAULT_LINKS.slice()
}

function loadState(): HomeState {
  return {
    theme: read(KEYS.theme, 'auto'),
    iconmode: read(KEYS.iconmode, 'icon'),
    bg: read(KEYS.bg, ''),
    radius: readInt(KEYS.radius, 12),
    gap: readInt(KEYS.gap, 12),
    engine: read(KEYS.engine, ''),
    nolabel: read(KEYS.nolabel, '0') === '1',
    compact: read(KEYS.compact, '0') === '1',
    links: loadLinks()
  }
}

/* 只在字段被赋值时写回，首次加载不写 */
function persistKey(key: keyof HomeState, value: HomeState[keyof HomeState]): void {
  switch (key) {
    case 'nolabel':
    case 'compact':
      write(KEYS[key], value ? '1' : '0')
      break
    case 'links':
      write(KEYS[key], JSON.stringify(value))
      break
    case 'radius':
    case 'gap':
      write(KEYS[key], String(value))
      break
    default:
      write(KEYS[key], String(value))
  }
}

/* 首页状态：响应式 + 自动持久化 + 副作用（主题 / 样式 / 背景） */
export function useHomeStore() {
  const [state, setState] = useState<HomeState>(loadState)

  const patch = useCallback((partial: Partial<HomeState>) => {
    setState((prev) => ({ ...prev, ...partial }))
    ;(Object.keys(partial) as Array<keyof HomeState>).forEach((k) => {
      persistKey(k, partial[k] as HomeState[typeof k])
    })
  }, [])

  /* 跟随系统深色 */
  const [systemDark, setSystemDark] = useState(() =>
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  )
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    if (mq.addEventListener) mq.addEventListener('change', onChange)
    return () => { if (mq.removeEventListener) mq.removeEventListener('change', onChange) }
  }, [])

  /* 深色模式 */
  useEffect(() => {
    let t = state.theme
    if (t === 'auto') t = systemDark ? 'dark' : 'light'
    document.documentElement.dataset.theme = t === 'dark' ? 'dark' : 'light'
  }, [state.theme, systemDark])

  /* 圆角与图标间距 */
  useEffect(() => {
    const root = document.documentElement.style
    root.setProperty('--radius', state.radius + 'px')
    root.setProperty('--radius-s', Math.max(0, state.radius - 4) + 'px')
    root.setProperty('--gap', state.gap + 'px')
  }, [state.radius, state.gap])

  /* 自定义背景图时隐藏光斑 */
  useEffect(() => {
    document.body.classList.toggle('has-bg', !!state.bg)
  }, [state.bg])

  /* 无字模式 / 简洁模式：由 body class 驱动样式与过场动画 */
  useEffect(() => {
    document.body.classList.toggle('no-label', state.nolabel)
    document.body.classList.toggle('compact', state.compact)
  }, [state.nolabel, state.compact])

  return { state, patch }
}
