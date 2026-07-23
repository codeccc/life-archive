import { useMemo } from 'react'
import { Dimension, DIMENSIONS, DIMENSION_MAP, Fragment } from '../types'
import { FragmentCard } from './FragmentCard'

interface Props {
  fragments: Fragment[]
  active: Dimension | 'all'
  setActive: (d: Dimension | 'all') => void
  onEdit: (f: Fragment) => void
  onDelete: (id: string) => void
}

// 分维度浏览 —— 按八个维度切分人生
export function DimensionView({ fragments, active, setActive, onEdit, onDelete }: Props) {
  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const f of fragments) c[f.dimension] = (c[f.dimension] || 0) + 1
    return c
  }, [fragments])

  const shown = useMemo(() => {
    const list = active === 'all' ? fragments : fragments.filter(f => f.dimension === active)
    return [...list].sort((a, b) => b.updatedAt - a.updatedAt)
  }, [fragments, active])

  if (fragments.length === 0) return null

  return (
    <div className="dimension-view">
      <header className="view-head">
        <h2>🗂️ 分维度</h2>
        <p className="view-sub">从不同的切面,看见完整的自己</p>
      </header>

      <div className="dim-tabs">
        <button
          className={'dim-tab' + (active === 'all' ? ' active' : '')}
          onClick={() => setActive('all')}
        >
          全部 <em>{fragments.length}</em>
        </button>
        {DIMENSIONS.map(d => (
          <button
            key={d.key}
            className={'dim-tab' + (active === d.key ? ' active' : '')}
            style={active === d.key ? { borderColor: d.color, color: d.color } : {}}
            onClick={() => setActive(d.key)}
          >
            {d.emoji} {d.label} <em>{counts[d.key] || 0}</em>
          </button>
        ))}
      </div>

      <div className="frag-list">
        {shown.length === 0 ? (
          <div className="empty-hint">
            这个维度还没有记录。{active !== 'all' && DIMENSION_MAP[active as Dimension].hint}
          </div>
        ) : (
          shown.map(f => (
            <FragmentCard key={f.id} fragment={f} onEdit={onEdit} onDelete={onDelete} />
          ))
        )}
      </div>
    </div>
  )
}
