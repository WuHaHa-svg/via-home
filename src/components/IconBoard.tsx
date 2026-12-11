import { useState } from 'react'
import { createPortal } from 'react-dom'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  MouseSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  useSensor,
  useSensors
} from '@dnd-kit/core'
import type {
  CollisionDetection,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import CategoryGrid from './CategoryGrid'
import SiteTile from './SiteTile'
import { getLinkId } from '../utils/linkId'
import type { Category, Link } from '../config'

const CATEGORY_PREFIX = 'category:'

type CategoriesUpdater = (prev: Category[]) => Category[]
type RectLike = { top: number; left: number; width: number; height: number }

/* 落点优先按手指/指针位置判定；指针不在任何目标上时才退回中心距离。
   这样手指按在图标上半部分时，不会按整块磁贴的中心算到下面一格。 */
const pointerFirst: CollisionDetection = (args) => {
  const pointerCollisions = pointerWithin(args).filter(({ id }) => id !== args.active.id)
  return pointerCollisions.length > 0 ? pointerCollisions : closestCenter(args)
}

interface Props {
  categories: Category[]
  mode: string
  onChange: (updater: CategoriesUpdater) => void
  onAdd: () => void
  onDragStart: () => void
  onDragEnd: () => void
}

function isCategoryId(id: string): boolean {
  return id.startsWith(CATEGORY_PREFIX)
}

function findByLinkId(categories: Category[], id: string): Category | null {
  return categories.find((c) => c.links.some((l) => getLinkId(l) === id)) ?? null
}

function findByDropId(categories: Category[], id: string): Category | null {
  if (isCategoryId(id)) {
    const name = id.slice(CATEGORY_PREFIX.length)
    return categories.find((c) => c.name === name) ?? null
  }
  return findByLinkId(categories, id)
}

function findLink(categories: Category[], id: string): Link | null {
  for (const c of categories) {
    const link = c.links.find((l) => getLinkId(l) === id)
    if (link) return link
  }
  return null
}

/* 目标位置：落在分类空白处则追加，落在某个图标上则按指针中心决定插入到其前/后 */
function getInsertIndex(
  overLinks: Link[],
  overId: string,
  activeRect: RectLike | null,
  overRect: RectLike | null
): number {
  if (isCategoryId(overId)) return overLinks.length
  const overIndex = overLinks.findIndex((l) => getLinkId(l) === overId)
  if (overIndex < 0) return overLinks.length
  if (!activeRect || !overRect) return overIndex

  const dx = (activeRect.left + activeRect.width / 2) - (overRect.left + overRect.width / 2)
  const dy = (activeRect.top + activeRect.height / 2) - (overRect.top + overRect.height / 2)
  const after = Math.abs(dy) > Math.abs(dx) ? dy > 0 : dx > 0
  return overIndex + (after ? 1 : 0)
}

function moveBetween(
  prev: Category[],
  activeId: string,
  overId: string,
  activeRect: RectLike | null,
  overRect: RectLike | null
): Category[] {
  const from = findByLinkId(prev, activeId)
  const to = findByDropId(prev, overId)
  if (!from || !to || from.name === to.name) return prev

  const activeIndex = from.links.findIndex((l) => getLinkId(l) === activeId)
  if (activeIndex < 0) return prev
  const link = from.links[activeIndex]
  const insertIndex = getInsertIndex(to.links, overId, activeRect, overRect)

  return prev.map((c) => {
    if (c.name === from.name) {
      return { ...c, links: c.links.filter((l) => l !== link) }
    }
    if (c.name === to.name) {
      const links = c.links.slice()
      links.splice(insertIndex, 0, link)
      return { ...c, links }
    }
    return c
  })
}

/* 拖拽结束后清掉没有图标的分类；拖拽过程中保留空分类，避免半路消失 */
function pruneEmpty(categories: Category[]): Category[] {
  const next = categories.filter((c) => c.links.length > 0)
  return next.length === categories.length ? categories : next
}

export default function IconBoard({
  categories, mode, onChange, onAdd, onDragStart, onDragEnd
}: Props) {
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 350, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  function handleStart(event: DragStartEvent) {
    setActiveId(String(event.active.id))
    onDragStart()
  }

  function handleOver(event: DragOverEvent) {
    const { active, over } = event
    if (!over) return
    const activeId = String(active.id)
    const overId = String(over.id)
    const from = findByLinkId(categories, activeId)
    const to = findByDropId(categories, overId)
    if (!from || !to || from.name === to.name) return

    onChange((prev) => moveBetween(
      prev, activeId, overId, active.rect.current.translated, over.rect
    ))
  }

  function handleEnd(event: DragEndEvent) {
    setActiveId(null)
    onDragEnd()
    const { active, over } = event

    if (!over) {
      onChange(pruneEmpty)
      return
    }
    const activeId = String(active.id)
    const overId = String(over.id)

    onChange((prev) => {
      let next = prev
      const from = findByLinkId(prev, activeId)
      const to = findByDropId(prev, overId)

      if (from && to) {
        if (from.name !== to.name) {
          next = moveBetween(prev, activeId, overId, active.rect.current.translated, over.rect)
        } else if (activeId !== overId) {
          const oldIndex = from.links.findIndex((l) => getLinkId(l) === activeId)
          const newIndex = isCategoryId(overId)
            ? from.links.length - 1
            : from.links.findIndex((l) => getLinkId(l) === overId)
          if (oldIndex >= 0 && newIndex >= 0 && oldIndex !== newIndex) {
            next = prev.map((c) =>
              c.name === from.name ? { ...c, links: arrayMove(c.links, oldIndex, newIndex) } : c
            )
          }
        }
      }
      return pruneEmpty(next)
    })
  }

  function handleCancel() {
    setActiveId(null)
    onDragEnd()
    onChange(pruneEmpty)
  }

  const activeLink = activeId ? findLink(categories, activeId) : null

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerFirst}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={handleStart}
      onDragOver={handleOver}
      onDragEnd={handleEnd}
      onDragCancel={handleCancel}
    >
      {categories.map((cat, i) => (
        <CategoryGrid
          key={cat.name}
          category={cat}
          mode={mode}
          isLast={i === categories.length - 1}
          onAdd={onAdd}
        />
      ))}

      {/* .sections 带 transform，会成为 fixed 定位的包含块；
          把覆盖层挂到 body，避免整体被 header + search 的高度顶偏。 */}
      {createPortal(
        <DragOverlay dropAnimation={{ duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' }}>
          {activeLink ? (
            <SiteTile
              link={activeLink}
              mode={mode}
              className="drag-overlay-tile"
              tabIndex={-1}
              onClick={(e) => e.preventDefault()}
            />
          ) : null}
        </DragOverlay>,
        document.body
      )}
    </DndContext>
  )
}
