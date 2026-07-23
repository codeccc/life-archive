import { useMemo } from 'react'
import { Fragment } from '../types'
import { FragmentCard } from './FragmentCard'

interface Props {
  fragments: Fragment[]
  onEdit: (f: Fragment) => void
  onDelete: (id: string) => void
}

// 编年史 —— 按"发生时间"降序聚合成年份分组
export function TimelineView({ fragments, onEdit, onDelete }: Props) {
  const groups = useMemo(() => {
    const withDate = fragments.filter(f => f.date)
    const noDate = fragments.filter(f => !f.date)

    // 按发生时间倒序
    withDate.sort((a, b) => (a.date < b.date ? 1 : -1))

    const byYear = new Map<string, Fragment[]>()
    for (const f of withDate) {
      const year = f.date.slice(0, 4) || '未知'
      if (!byYear.has(year)) byYear.set(year, [])
      byYear.get(year)!.push(f)
    }
    return { byYear, noDate }
  }, [fragments])

  if (fragments.length === 0) return null

  return (
    <div className="timeline">
      <header className="view-head">
        <h2>🕰️ 编年史</h2>
        <p className="view-sub">你走过的路,按时间铺陈开来</p>
      </header>

      {Array.from(groups.byYear.entries()).map(([year, items]) => (
        <section key={year} className="year-group">
          <div className="year-label">
            <span className="year-num">{year}</span>
            <span className="year-count">{items.length} 个碎片</span>
          </div>
          <div className="year-items">
            {items.map(f => (
              <FragmentCard key={f.id} fragment={f} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </div>
        </section>
      ))}

      {groups.noDate.length > 0 && (
        <section className="year-group">
          <div className="year-label">
            <span className="year-num" style={{ opacity: 0.5 }}>未标注时间</span>
            <span className="year-count">{groups.noDate.length} 个碎片</span>
          </div>
          <div className="year-items">
            {groups.noDate.map(f => (
              <FragmentCard key={f.id} fragment={f} onEdit={onEdit} onDelete={onDelete} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
