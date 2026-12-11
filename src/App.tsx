import { useEffect, useRef, useState } from 'react'
import type { FormEvent, SyntheticEvent } from 'react'
import SiteTile from './components/SiteTile'
import { useGridSortable } from './hooks/useGridSortable'
import { ENGINES } from './config'
import type { Link } from './config'
import { useHomeStore } from './store'

const themeOptions = [
  { v: 'auto', name: '跟随系统' },
  { v: 'light', name: '浅色' },
  { v: 'dark', name: '深色' }
]
const modeOptions = [
  { v: 'icon', name: '图标' },
  { v: 'text', name: '文字' }
]
const weeks = ['日', '一', '二', '三', '四', '五', '六']
const pad = (n: number) => (n < 10 ? '0' + n : '' + n)

export default function App() {
  const { state, patch } = useHomeStore()

  /* ---------- 时钟与问候 ---------- */
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(t)
  }, [])
  const hm = pad(now.getHours()) + ':' + pad(now.getMinutes())
  const clock = state.compact ? hm + ':' + pad(now.getSeconds()) : hm
  const dateText =
    (now.getMonth() + 1) + '月' + now.getDate() + '日 星期' + weeks[now.getDay()]
  const greet = (() => {
    const h = now.getHours()
    return h < 5 ? '夜深了' : h < 9 ? '早上好' : h < 12 ? '上午好'
      : h < 14 ? '中午好' : h < 18 ? '下午好' : h < 23 ? '晚上好' : '夜深了'
  })()

  /* ---------- 搜索 ---------- */
  const [query, setQuery] = useState('')
  const activeEngine = ENGINES.find((e) => e.key === state.engine) || ENGINES[0]
  function doSearch(e: FormEvent) {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    window.location.href = activeEngine.url + encodeURIComponent(q)
  }

  /* ---------- 设置弹窗（全部即时生效） ---------- */
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [bgDraft, setBgDraft] = useState('')
  const [radiusDraft, setRadiusDraft] = useState(12)
  const [gapDraft, setGapDraft] = useState(12)

  function openSettings() {
    setBgDraft(state.bg)
    setRadiusDraft(state.radius)
    setGapDraft(state.gap)
    setSettingsOpen(true)
  }
  function onBgInput(e: SyntheticEvent<HTMLInputElement>) {
    const v = e.currentTarget.value
    setBgDraft(v)
    patch({ bg: v.trim() })
  }
  /* 滑块：拖动中只更新数字，手指离开（原生 change）才应用。
     React 的 onChange 在 range 上对应 input 事件，原生 change 需直接监听。 */
  const radiusRef = useRef<HTMLInputElement>(null)
  const gapRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const r = radiusRef.current
    const g = gapRef.current
    const onR = () => { if (r) patch({ radius: Number(r.value) }) }
    const onG = () => { if (g) patch({ gap: Number(g.value) }) }
    r?.addEventListener('change', onR)
    g?.addEventListener('change', onG)
    return () => {
      r?.removeEventListener('change', onR)
      g?.removeEventListener('change', onG)
    }
  }, [patch])

  /* ---------- 添加图标弹窗 ---------- */
  const [addOpen, setAddOpen] = useState(false)
  const [addUrl, setAddUrl] = useState('')
  const [addName, setAddName] = useState('')
  function openAdd() {
    setAddUrl('')
    setAddName('')
    setAddOpen(true)
  }
  function saveAdd() {
    const url = addUrl.trim()
    const name = addName.trim()
    if (!url) { toast('请填写网址'); return }
    if (!name) { toast('请填写名字'); return }
    const finalUrl = /^https?:\/\//i.test(url) ? url : 'https://' + url
    patch({ links: [...state.links, { name, url: finalUrl }] })
    setAddOpen(false)
  }

  /* ---------- 通知 toast ---------- */
  const [toastMsg, setToastMsg] = useState('')
  const [toastVisible, setToastVisible] = useState(false)
  const toastTimer = useRef<number | null>(null)
  function toast(msg: string) {
    setToastMsg(msg)
    setToastVisible(true)
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastVisible(false), 1800)
  }
  useEffect(() => () => {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
  }, [])

  /* ---------- 图标拖拽排序 ---------- */
  const gridRef = useRef<HTMLElement>(null)
  const suppressClick = useRef(false)
  useGridSortable(gridRef, {
    onReorder: (links: Link[]) => patch({ links }),
    onStart: () => { suppressClick.current = true },
    onEnd: () => {
      window.setTimeout(() => { suppressClick.current = false }, 300)
    }
  })
  /* 拖拽结束后屏蔽紧随其后的 click，避免误触打开网站 */
  useEffect(() => {
    const handler = (ev: MouseEvent) => {
      if (suppressClick.current) { ev.stopPropagation(); ev.preventDefault() }
    }
    document.addEventListener('click', handler, true)
    return () => document.removeEventListener('click', handler, true)
  }, [])

  const bgStyle = {
    backgroundImage: state.bg ? 'url("' + state.bg + '")' : ''
  }

  return (
    <>
      <div className="bg">
        <span className="blob b1"></span>
        <span className="blob b2"></span>
        <span className="blob b3"></span>
        <div id="bgImg" style={bgStyle}></div>
      </div>

      <div id="settingsBtn" className="glass" title="设置" onClick={openSettings}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
        </svg>
      </div>

      <main>
        <div className="top">
          <header>
            <div id="greet">{greet}</div>
            <div id="clock" onClick={() => patch({ compact: !state.compact })}>{clock}</div>
            <div id="date">{dateText}</div>
          </header>

          <form className="glass search" onSubmit={doSearch}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7"></circle>
              <line x1="16.5" y1="16.5" x2="21" y2="21"></line>
            </svg>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
              placeholder="搜索，回车前往"
              autoComplete="off"
            />
          </form>
        </div>

        <nav id="grid" className="grid" ref={gridRef}>
          {state.links.map((link) => (
            <SiteTile key={state.iconmode + '|' + link.url} link={link} mode={state.iconmode} />
          ))}
          <button type="button" className="tile glass" onClick={openAdd}>
            <span className="mark bare">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </span>
            <span className="label">添加</span>
          </button>
        </nav>
      </main>

      {/* 设置弹窗（所有改动即时生效，右上角关闭） */}
      <div
        className={settingsOpen ? 'mask show' : 'mask'}
        onClick={(e) => { if (e.target === e.currentTarget) setSettingsOpen(false) }}
      >
        <div className="modal glass">
          <div className="modal-head">
            <div className="modal-title">设置</div>
            <button type="button" className="icon-btn" title="关闭" onClick={() => setSettingsOpen(false)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="5" y1="5" x2="19" y2="19"></line>
                <line x1="19" y1="5" x2="5" y2="19"></line>
              </svg>
            </button>
          </div>

          <div className="field">
            <div className="field-label">深色模式</div>
            <div className="seg" id="themeSeg">
              {themeOptions.map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  className={state.theme === opt.v ? 'active' : ''}
                  onClick={() => patch({ theme: opt.v })}
                >{opt.name}</button>
              ))}
            </div>
          </div>

          <div className="field">
            <div className="field-label">搜索引擎</div>
            <div className="seg" id="engines">
              {ENGINES.map((e) => (
                <button
                  key={e.key}
                  type="button"
                  className={activeEngine.key === e.key ? 'active' : ''}
                  onClick={() => patch({ engine: e.key })}
                >{e.name}</button>
              ))}
            </div>
          </div>

          <div className="field">
            <div className="field-label">图标模式</div>
            <div className="seg" id="modeSeg">
              {modeOptions.map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  className={state.iconmode === opt.v ? 'active' : ''}
                  onClick={() => patch({ iconmode: opt.v })}
                >{opt.name}</button>
              ))}
            </div>
            <div className="seg" id="noLabelSeg">
              <button
                type="button"
                className={state.nolabel ? 'active' : ''}
                onClick={() => patch({ nolabel: !state.nolabel })}
              >无字模式 · {state.nolabel ? '已开启' : '已关闭'}</button>
            </div>
          </div>

          <div className="field">
            <div className="field-label">背景图（填图片 URL 或 file:// 路径，留空恢复默认）</div>
            <input
              type="text"
              className="text-input"
              placeholder="https://... 或 file:///storage/emulated/0/..."
              value={bgDraft}
              onChange={onBgInput}
            />
          </div>

          <div className="field">
            <div className="field-label">圆角大小 <b>{radiusDraft}</b> px</div>
            <input
              ref={radiusRef}
              type="range" min="0" max="24" step="1"
              value={radiusDraft}
              onChange={(e) => setRadiusDraft(Number(e.target.value))}
            />
          </div>

          <div className="field">
            <div className="field-label">图标间距 <b>{gapDraft}</b> px</div>
            <input
              ref={gapRef}
              type="range" min="0" max="24" step="1"
              value={gapDraft}
              onChange={(e) => setGapDraft(Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      {/* 添加图标弹窗 */}
      <div
        className={addOpen ? 'mask show' : 'mask'}
        onClick={(e) => { if (e.target === e.currentTarget) setAddOpen(false) }}
      >
        <div className="modal glass">
          <div className="modal-head">
            <div className="modal-title">添加图标</div>
            <button type="button" className="icon-btn" title="关闭" onClick={() => setAddOpen(false)}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="5" y1="5" x2="19" y2="19"></line>
                <line x1="19" y1="5" x2="5" y2="19"></line>
              </svg>
            </button>
          </div>
          <div className="field">
            <div className="field-label">网址</div>
            <input
              value={addUrl}
              onChange={(e) => setAddUrl(e.target.value)}
              type="text"
              className="text-input"
              placeholder="例如 https://www.example.com"
            />
          </div>
          <div className="field">
            <div className="field-label">名字</div>
            <input
              value={addName}
              onChange={(e) => setAddName(e.target.value)}
              type="text"
              className="text-input"
              placeholder="例如 示例网站"
            />
          </div>
          <div className="btn-row">
            <button type="button" className="btn" onClick={() => setAddOpen(false)}>取消</button>
            <button type="button" className="btn primary" onClick={saveAdd}>保存</button>
          </div>
        </div>
      </div>

      <div id="toast" className={toastVisible ? 'toast glass show' : 'toast glass'}>{toastMsg}</div>
    </>
  )
}
