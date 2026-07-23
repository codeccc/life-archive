import { Fragment, DIMENSION_MAP } from '../types'

interface CardProps {
  fragment: Fragment
  onEdit: (f: Fragment) => void
  onDelete: (id: string) => void
}

// 单个碎片卡片 —— 复用于所有视图
export function FragmentCard({ fragment, onEdit, onDelete }: CardProps) {
  const meta = DIMENSION_MAP[fragment.dimension]
  const moodEmoji = fragment.mood ? ['😔', '😕', '😐', '🙂', '✨'][fragment.mood - 1] : ''
  return (
    <article className="frag-card" style={{ borderLeftColor: meta.color }}>
      <div className="frag-head">
        <span className="frag-dim" style={{ color: meta.color }}>
          {meta.emoji} {meta.label}
        </span>
        {fragment.date && <span className="frag-date">{fragment.date}</span>}
        {moodEmoji && <span className="frag-mood">{moodEmoji}</span>}
        <div className="frag-ops">
          <button onClick={() => onEdit(fragment)} title="编辑">✎</button>
          <button onClick={() => { if (confirm('确定删除这个碎片?')) onDelete(fragment.id) }} title="删除">🗑</button>
        </div>
      </div>
      {fragment.title && <h3 className="frag-title">{fragment.title}</h3>}
      {fragment.content && <p className="frag-content">{fragment.content}</p>}
      {fragment.tags.length > 0 && (
        <div className="frag-tags">
          {fragment.tags.map(t => <span key={t} className="tag">#{t}</span>)}
        </div>
      )}
    </article>
  )
}
