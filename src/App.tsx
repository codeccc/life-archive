import { useEffect, useRef, useState } from 'react'
import {
  ArchiveData, Dimension, Fragment,
} from './types'
import {
  loadData, saveData, uid, exportData, importData, mergeData,
} from './storage'
import { setStorageScope } from './scope'
import { Account, currentAccount, signOut } from './auth'
import { AuthGate } from './components/AuthGate'
import { Capture } from './components/Capture'
import { TimelineView } from './components/TimelineView'
import { DimensionView } from './components/DimensionView'
import { SearchView } from './components/SearchView'
import { Stats } from './components/Stats'
import { MilestoneCanvas } from './components/MilestoneCanvas'
import { ReadingMode } from './components/ReadingMode'
import { ChatView } from './components/ChatView'
import { ExtractedFragment } from './llm'

type View = 'capture' | 'chat' | 'timeline' | 'dimension' | 'search'

// ============================================================
// 外壳:未登录先登录,登录后按账号 id 重挂载主体
// key={account.id} 是关键 —— 切换账号时整个主体重建,
// 内存里的上一份数据、选中态、示例态全部丢弃,杜绝串号。
// ============================================================
export default function App() {
  const [account, setAccount] = useState<Account | null>(() => currentAccount())

  if (!account) return <AuthGate onAuthed={setAccount} />

  return (
    <ArchiveApp
      key={account.id}
      account={account}
      onSignOut={() => {
        signOut()
        setAccount(null)
      }}
    />
  )
}

function ArchiveApp({ account, onSignOut }: { account: Account; onSignOut: () => void }) {
  // 先绑定存储作用域,再读数据 —— 顺序不能变,否则会读到上一个账号的 key
  setStorageScope(account.id)

  const [data, setData] = useState<ArchiveData>(() => loadData())
  const [sample, setSample] = useState<ArchiveData | null>(null) // 示例模式:非空即处于示例展示
  const [view, setView] = useState<View>('capture')
  const [activeDim, setActiveDim] = useState<Dimension | 'all'>('all')
  const [editing, setEditing] = useState<Fragment | null>(null)
  const [reading, setReading] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)

  const sampleMode = sample !== null
  const active = sample ?? data            // 当前展示的数据源
  // 变更落到当前数据源:示例态改示例(不持久化),否则改真实数据
  const setActive = (fn: (d: ArchiveData) => ArchiveData) => {
    if (sampleMode) setSample(d => (d ? fn(d) : d))
    else setData(fn)
  }

  // 仅持久化真实数据;示例数据永不落盘
  useEffect(() => { saveData(data) }, [data])

  const setOwner = (owner: string) =>
    setActive((d: ArchiveData) => ({ ...d, owner }))

  const upsertFragment = (frag: Fragment) => {
    setActive((d: ArchiveData) => {
      const idx = d.fragments.findIndex(f => f.id === frag.id)
      const fragments = [...d.fragments]
      if (idx >= 0) fragments[idx] = frag
      else fragments.unshift(frag)
      return { ...d, fragments }
    })
    setEditing(null)
  }

  const deleteFragment = (id: string) =>
    setActive((d: ArchiveData) => ({ ...d, fragments: d.fragments.filter(f => f.id !== id) }))

  // 从对话提取的碎片批量入库
  const insertExtracted = (frags: ExtractedFragment[]) => {
    const now = Date.now()
    const created: Fragment[] = frags.map((f, i) => ({
      id: uid(), dimension: f.dimension, title: f.title, content: f.content,
      tags: f.tags, date: f.date, isMilestone: f.isMilestone, turning: f.turning,
      createdAt: now + i, updatedAt: now + i,
    }))
    setActive((d: ArchiveData) => ({ ...d, fragments: [...created, ...d.fragments] }))
  }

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

  // 示例模式切换:载入时独立展示(不碰真实数据),退出时恢复
  const toggleSample = async () => {
    if (sampleMode) { setSample(null); return }
    try {
      const res = await fetch(import.meta.env.BASE_URL + 'sample-life.json')
      setSample(await res.json())
    } catch (e) {
      alert('载入示例失败:' + (e as Error).message)
    }
  }

  const editFragment = (f: Fragment) => { setEditing(f); setView('capture') }
  const total = active.fragments.length

  return (
    <div className="app">
      {/* ========== 左栏 1/4:人生足迹画布 ========== */}
      <section className="col col-canvas">
        <header className="canvas-head">
          <h2>🌳 人生足迹</h2>
          <p>{sampleMode ? '示例人物 · 沈明远' : '重大节点,随岁月生长'}</p>
        </header>
        <MilestoneCanvas
          fragments={active.fragments}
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

        <div className="account-bar">
          <span className="account-mail" title={account.email}>👤 {account.email}</span>
          <button onClick={onSignOut} title="退出登录:记录仍按账号保留在本机,不会删除">
            退出
          </button>
        </div>

        <div className="owner-box">
          <label>史册主人</label>
          <input
            value={active.owner}
            onChange={e => setOwner(e.target.value)}
            placeholder="写下你的名字…"
          />
        </div>

        <nav className="nav">
          <button className={view === 'capture' ? 'active' : ''} onClick={() => setView('capture')}>
            <span>✍️</span> 记一笔
          </button>
          <button className={view === 'chat' ? 'active' : ''} onClick={() => setView('chat')}>
            <span>💬</span> 对话录入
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
        <Stats fragments={active.fragments} />

        <div className="data-actions">
          <button onClick={() => exportData(data)} title="导出为 JSON,数据永远属于你">
            ⬇ 导出备份
          </button>
          <button onClick={() => importRef.current?.click()}>
            ⬆ 导入
          </button>
          <button
            className={sampleMode ? 'sample-on' : ''}
            onClick={toggleSample}
            title={sampleMode ? '退出示例,回到你自己的史册' : '载入虚构人物沈明远的一生(独立展示,不影响你的数据)'}
          >
            {sampleMode ? '🚪 退出示例人物' : '🎭 载入示例人物'}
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
          🔒 当前账号（{account.email}）的记录只存于本机浏览器，与其它账号互相隔离、不会上传服务器。
          请定期「导出备份」以防丢失。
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
        {view === 'chat' && (
          <ChatView onInsert={insertExtracted} newId={uid} />
        )}
        {view === 'timeline' && (
          <TimelineView
            fragments={active.fragments}
            onEdit={editFragment}
            onDelete={deleteFragment}
          />
        )}
        {view === 'dimension' && (
          <DimensionView
            fragments={active.fragments}
            active={activeDim}
            setActive={setActiveDim}
            onEdit={editFragment}
            onDelete={deleteFragment}
          />
        )}
        {view === 'search' && (
          <SearchView
            fragments={active.fragments}
            onEdit={editFragment}
            onDelete={deleteFragment}
          />
        )}

        {total === 0 && view !== 'capture' && view !== 'chat' && (
          <div className="empty-hint">
            还没有任何记录。去「记一笔」写下第一个碎片吧 —— 哪怕只是一句话。
          </div>
        )}
      </main>

      {reading && <ReadingMode data={active} onClose={() => setReading(false)} />}
    </div>
  )
}
