import type { Link } from '../config'

/* dnd-kit 需要跨容器稳定的 id。这里按 link 对象本身发号，
   移动图标时复用同一个对象引用，id 就不会因换分类而改变。 */
const ids = new WeakMap<Link, string>()
let seq = 0

export function getLinkId(link: Link): string {
  const existing = ids.get(link)
  if (existing) return existing
  const id = 'link-' + (++seq).toString(36)
  ids.set(link, id)
  return id
}
