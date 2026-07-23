import { useEffect, useRef, useState } from 'react'
import {
  ArchiveData, Dimension, Fragment,
} from './types'
import {
  loadData, saveData, uid, exportData, importData, mergeData,
} from './storage'
import { Capture } from './components/Capture'
import { TimelineView } from './components/TimelineView'
import { DimensionView } from './components/DimensionView'
import { SearchView } from './components/SearchView'
import { Stats } from './components/Stats'
import { MilestoneCanvas } from './components/MilestoneCanvas'
import { ReadingMode } from './components/ReadingMode'

type View = 'capture' | 'timeline' | 'dimension' | 'search'

export default function App() {
  const [data, setData] = useState<ArchiveData>(() => loadData())
  const [view, setView] = useState<View>('capture')
  const [activeDim, setActiveDim] = useState<Dimension | 'all'>('all')
  const [editing, setEditing] = useState<Fragment | null>(null)
  const [reading, setReading] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)

  // 每次变更自动持久化
  useEffect(() => { saveData(data) }, [data])

  const setOwner = (owner: string) =>
    setData(d => ({ ...d, owner }))

  const upsertFragment = (frag: Fragment) => {
    setData(d => {
      const idx = d.fragments.findIndex(f => f.id === frag.id)
      const fragments = [...d.fragments]
      if (idx >= 0) fragments[idx] = frag
      else fragments.unshift(frag)
      return { ...d, fragments }
    })
    setEditing(null)
  }

  const deleteFragment = (id: string) =>
    setData(d => ({ ...d, fragments: d.fragments.filter(f => f.id !== id) }))

  const newFragment = (dimension: Dimension): Fragment => ({
    id: uid(),
    dimension,
    title: '',
    content: '',
    tags: [],
    date: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  })

  const handleImport = async (file: File) => {
    try {
      const incoming = await importData(file)
      setData(prev => mergeData(prev, incoming))
      alert('导入成功,已与现有记录合并 ✓')
    } catch (e) {
      alert('导入失败:' + (e as Error).message)
    }
  }

  const editFragment = (f: Fragment) => { setEditing(f); setView('capture') }
  const total = data.fragments.length

  return (
    <div className="app">
      {/* ========== 左栏 1/4:人生足迹画布 ========== */}
      <section className="col col-canvas">
        <header className="canvas-head">
          <h2>🌳 人生足迹</h2>
          <p>重大节点,随岁月生长</p>
        </header>
        <MilestoneCanvas
          fragments={data.fragments}
          onSelect={editFragment}
          selectedId={editing?.id}
        />
      </section>

      {/* ========== 中栏 1/4:品牌 + 菜单 + 统计 ========== */}
      <section className="col col-menu">
        <div className="brand">
          <div className="brand-mark">冊</div>
          <div>
            <h1>人生史册</h1>
            <p className="brand-sub">Life Archive</p>
          </div>
        </div>

        <div className="owner-box">
          <label>史册主人</label>
          <input
            value={data.owner}
            onChange={e => setOwner(e.target.value)}
            placeholder="写下你的名字…"
          />
        </div>

        <nav className="nav">
          <button className={view === 'capture' ? 'active' : ''} onClick={() => setView('capture')}>
            <span>✍️</span> 记一笔
          </button>
          <button className={view === 'timeline' ? 'active' : ''} onClick={() => setView('timeline')}>
            <span>🕰️</span> 编年史
          </button>
          <button className={view === 'dimension' ? 'active' : ''} onClick={() => setView('dimension')}>
            <span>🗂️</span> 分维度
          </button>
          <button className={view === 'search' ? 'active' : ''} onClick={() => setView('search')}>
            <span>🔍</span> 检索
          </button>
        </nav>

        <button className="read-entry" onClick={() => setReading(true)}>
          📖 阅读这本人生之书
        </button>

        <div className="stats-title">此生足迹</div>
        <Stats fragments={data.fragments} />

        <div className="data-actions">
          <button onClick={() => exportData(data)} title="导出为 JSON,数据永远属于你">
            ⬇ 导出备份
          </button>
          <button onClick={() => importRef.current?.click()}>
            ⬆ 导入
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={e => {
              const f = e.target.files?.[0]
              if (f) handleImport(f)
              e.target.value = ''
            }}
          />
        </div>

        <p className="privacy-note">
          🔒 所有记录仅存于本机浏览器,不会上传任何服务器。请定期「导出备份」以防丢失。
        </p>
      </section>

      {/* ========== 右栏 1/2:主操作区 ========== */}
      <main className="col col-main">
        {view === 'capture' && (
          <Capture
            key={editing?.id || 'new'}
            editing={editing}
            newFragment={newFragment}
            onSave={upsertFragment}
            onCancelEdit={() => setEditing(null)}
          />
        )}
        {view === 'timeline' && (
          <TimelineView
            fragments={data.fragments}
            onEdit={editFragment}
            onDelete={deleteFragment}
          />
        )}
        {view === 'dimension' && (
          <DimensionView
            fragments={data.fragments}
            active={activeDim}
            setActive={setActiveDim}
            onEdit={editFragment}
            onDelete={deleteFragment}
          />
        )}
        {view === 'search' && (
          <SearchView
            fragments={data.fragments}
            onEdit={editFragment}
            onDelete={deleteFragment}
          />
        )}

        {total === 0 && view !== 'capture' && (
          <div className="empty-hint">
            还没有任何记录。去「记一笔」写下第一个碎片吧 —— 哪怕只是一句话。
          </div>
        )}
      </main>

      {reading && <ReadingMode data={data} onClose={() => setReading(false)} />}
    </div>
  )
}
