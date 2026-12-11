import { useDroppable } from '@dnd-kit/core'
import { SortableContext, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { CSSProperties } from 'react'
import SiteTile from './SiteTile'
import { getLinkId } from '../utils/linkId'
import type { Category, Link } from '../config'

interface Props {
  category: Category
  mode: string
  isLast: boolean
  onAdd: () => void
}

function SortableTile({ link, mode, categoryName }: {
  link: Link
  mode: string
  categoryName: string
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: getLinkId(link),
    data: { type: 'tile', categoryName },
    transition: { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' }
  })

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition
  }

  return (
    <SiteTile
      ref={setNodeRef}
      style={style}
      className={isDragging ? 'tile-dragging' : ''}
      link={link}
      mode={mode}
      {...attributes}
      {...listeners}
    />
  )
}

export default function CategoryGrid({ category, mode, isLast, onAdd }: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'category:' + category.name,
    data: { type: 'category', categoryName: category.name }
  })

  return (
    <section className="category">
      <div className="category-title">{category.name}</div>
      <nav
        className={'grid' + (isOver ? ' is-over' : '')}
        ref={setNodeRef}
        data-category={category.name}
      >
        <SortableContext
          items={category.links.map(getLinkId)}
          strategy={rectSortingStrategy}
        >
          {category.links.map((link) => (
            <SortableTile
              key={getLinkId(link)}
              link={link}
              mode={mode}
              categoryName={category.name}
            />
          ))}
          {isLast && (
            <button type="button" className="tile glass" onClick={onAdd}>
              <span className="mark bare">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
              </span>
              <span className="label">添加</span>
            </button>
          )}
        </SortableContext>
      </nav>
    </section>
  )
}
