import { Fragment } from '../types'

interface Props { fragments: Fragment[] }

// 侧边栏小统计 —— 给坚持记录一点即时反馈
export function Stats({ fragments }: Props) {
  const total = fragments.length
  const dims = new Set(fragments.map(f => f.dimension)).size
  const tags = new Set(fragments.flatMap(f => f.tags)).size

  const years = fragments
    .filter(f => f.date)
    .map(f => parseInt(f.date.slice(0, 4)))
    .filter(y => !isNaN(y))
  const span = years.length ? Math.max(...years) - Math.min(...years) + 1 : 0

  return (
    <div className="stats">
      <div className="stat">
        <span className="stat-num">{total}</span>
        <span className="stat-label">碎片</span>
      </div>
      <div className="stat">
        <span className="stat-num">{dims}</span>
        <span className="stat-label">维度</span>
      </div>
      <div className="stat">
        <span className="stat-num">{tags}</span>
        <span className="stat-label">标签</span>
      </div>
      <div className="stat">
        <span className="stat-num">{span || '—'}</span>
        <span className="stat-label">跨度年</span>
      </div>
    </div>
  )
}
