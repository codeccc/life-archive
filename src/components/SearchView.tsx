import { useMemo, useState } from 'react'
import { Fragment } from '../types'
import { FragmentCard } from './FragmentCard'

interface Props {
  fragments: Fragment[]
  onEdit: (f: Fragment) => void
  onDelete: (id: string) => void
}

// 检索 —— 全文搜索 + 标签筛选,让史书能被"查询"
export function SearchView({ fragments, onEdit, onDelete }: Props) {
  const [q, setQ] = useState('')
  const [activeTag, setActiveTag] = useState<string | null>(null)

  // 汇总所有标签及词频
  const allTags = useMemo(() => {
    const c = new Map<string, number>()
    for (const f of fragments)
      for (const t of f.tags) c.set(t, (c.get(t) || 0) + 1)
    return Array.from(c.entries()).sort((a, b) => b[1] - a[1])
  }, [fragments])

  const results = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return fragments.filter(f => {
      const matchTag = !activeTag || f.tags.includes(activeTag)
      const matchKw = !kw ||
        f.title.toLowerCase().includes(kw) ||
        f.content.toLowerCase().includes(kw) ||
        f.tags.some(t => t.toLowerCase().includes(kw))
      return matchTag && matchKw
    }).sort((a, b) => b.updatedAt - a.updatedAt)
  }, [fragments, q, activeTag])

  return (
    <div className="search-view">
      <header className="view-head">
        <h2>🔍 检索</h2>
        <p className="view-sub">需要时,让过去的自己回答现在的问题</p>
      </header>

      <input
        className="search-input"
        value={q}
        onChange={e => setQ(e.target.value)}
        placeholder="搜索关键词、人名、地名、主题…"
        autoFocus
      />

      {allTags.length > 0 && (
        <div className="tag-cloud">
          {activeTag && (
            <button className="tag active" onClick={() => setActiveTag(null)}>
              #{activeTag} ✕
            </button>
          )}
          {allTags
            .filter(([t]) => t !== activeTag)
            .slice(0, 30)
            .map(([t, n]) => (
              <button key={t} className="tag" onClick={() => setActiveTag(t)}>
                #{t} <em>{n}</em>
              </button>
            ))}
        </div>
      )}

      <div className="search-count">
        {q || activeTag ? `找到 ${results.length} 个碎片` : `共 ${fragments.length} 个碎片`}
      </div>

      <div className="frag-list">
        {results.map(f => (
          <FragmentCard key={f.id} fragment={f} onEdit={onEdit} onDelete={onDelete} />
        ))}
      </div>
    </div>
  )
}
