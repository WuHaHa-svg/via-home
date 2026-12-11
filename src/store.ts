import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_CATEGORIES, KEYS } from './config'
import type { Category, Link } from './config'

export interface HomeState {
  theme: string
  iconmode: string
  bg: string
  radius: number
  gap: number
  engine: string
  nolabel: boolean
  compact: boolean
  cols: number
  categories: Category[]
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

function isLink(value: unknown): value is Link {
  if (!value || typeof value !== 'object') return false
  const link = value as Partial<Link>
  return typeof link.name === 'string' && typeof link.url === 'string'
}

function isCategory(value: unknown): value is Category {
  if (!value || typeof value !== 'object') return false
  const category = value as Partial<Category>
  return (
    typeof category.name === 'string' &&
    Array.isArray(category.links) &&
    category.links.every(isLink)
  )
}

function loadCategories(): Category[] {
  const raw = read(KEYS.categories, '')
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)
      /* 整份校验：不合法就直接回默认，不做逐字段兼容 */
      if (Array.isArray(parsed) && parsed.every(isCategory)) return parsed as Category[]
    } catch {
      /* 落到默认分类 */
    }
  }
  return DEFAULT_CATEGORIES.slice()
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
    cols: readInt(KEYS.cols, 4),
    categories: loadCategories()
  }
}

/* 只在字段被赋值时写回，首次加载不写 */
function persistKey(key: keyof HomeState, value: HomeState[keyof HomeState]): void {
  switch (key) {
    case 'nolabel':
    case 'compact':
      write(KEYS[key], value ? '1' : '0')
      break
    case 'categories':
      write(KEYS[key], JSON.stringify(value))
      break
    case 'radius':
    case 'gap':
    case 'cols':
      write(KEYS[key], String(value))
      break
    default:
      write(KEYS[key], String(value))
  }
}

export type StatePatch = Partial<HomeState> | ((prev: HomeState) => Partial<HomeState>)

/* 首页状态：响应式 + 自动持久化 + 副作用（主题 / 样式 / 背景） */
export function useHomeStore() {
  const [state, setState] = useState<HomeState>(loadState)
  const stateRef = useRef(state)
  stateRef.current = state

  /* 支持函数式更新，拖拽过程中连续改分类不会拿到过期 state */
  const patch = useCallback((value: StatePatch) => {
    const partial = typeof value === 'function' ? value(stateRef.current) : value
    const keys = Object.keys(partial) as Array<keyof HomeState>
    if (!keys.length) return
    const next = { ...stateRef.current, ...partial }
    stateRef.current = next
    setState(next)
    keys.forEach((k) => {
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

  /* 图标列数与主容器宽度：每列按 120px 计算，4/5/6 列 → 480/600/720px */
  useEffect(() => {
    const root = document.documentElement.style
    root.setProperty('--cols', String(state.cols))
    root.setProperty('--main-width', (state.cols * 120) + 'px')
  }, [state.cols])

  /* 背景高度在加载时锁定为初始视口高度：键盘弹出时可视视口收缩，
     但背景不跟随缩放，只被裁切底部。只在挂载时执行一次。 */
  useEffect(() => {
    document.documentElement.style.setProperty('--bg-h', window.innerHeight + 'px')
  }, [])

  /* 无字模式 / 简洁模式：由 body class 驱动样式与过场动画 */
  useEffect(() => {
    document.body.classList.toggle('no-label', state.nolabel)
    document.body.classList.toggle('compact', state.compact)
  }, [state.nolabel, state.compact])

  return { state, patch }
}
