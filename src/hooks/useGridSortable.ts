import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import Sortable from 'sortablejs'
import type { Link } from '../config'

interface SortableCallbacks {
  onReorder: (links: Link[]) => void
  onStart: () => void
  onEnd: () => void
}

/* 用 SortableJS 在 React 生命周期里托管拖拽。
   onEnd 时按 DOM 顺序构造新数组写回 state，并撤销库对 DOM 的直接改动，
   交由 React 按新数组重新渲染，避免虚拟 DOM 与真实 DOM 顺序错乱。 */
export function useGridSortable(
  gridRef: RefObject<HTMLElement | null>,
  callbacks: SortableCallbacks
): void {
  const cbRef = useRef(callbacks)
  cbRef.current = callbacks

  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return

    const sortable = Sortable.create(grid, {
      draggable: 'a.tile',          /* 只拖网站磁贴，"+" 添加按钮不参与 */
      animation: 180,               /* 让位动画 */
      delay: 350,                   /* 长按 350ms 进入拖拽 */
      delayOnTouchOnly: true,       /* 鼠标端无需长按 */
      touchStartThreshold: 10,      /* 长按期间移动超过 10px 视为滚动 */
      forceFallback: true,          /* 统一用 JS 拖拽，触摸端跟手可靠 */
      fallbackOnBody: true,         /* 替身挂到 body，避免被网格容器裁剪 */
      fallbackClass: 'sortable-fallback',
      fallbackTolerance: 0,         /* 不做额外死区，手指一动就跟随 */
      ghostClass: 'sortable-ghost',
      chosenClass: 'sortable-chosen',
      dragClass: 'sortable-drag',
      onStart() {
        cbRef.current.onStart()
      },
      onEnd(evt) {
        const ordered: Link[] = Array.from(
          grid.querySelectorAll<HTMLAnchorElement>('a.tile')
        ).map((el) => ({ name: el.dataset.name ?? '', url: el.dataset.url ?? '' }))

        /* 撤销 SortableJS 的 DOM 变更，让 React 按新数组重新渲染 */
        const { item, from, oldIndex } = evt
        if (oldIndex != null) {
          item.remove()
          const ref = from.children[oldIndex] ?? null
          from.insertBefore(item, ref)
        }

        cbRef.current.onReorder(ordered)
        cbRef.current.onEnd()
      }
    })

    return () => sortable.destroy()
  }, [gridRef])
}
