import { useEffect, useMemo, useState } from 'react'
import { ArchiveData, Fragment, DIMENSION_MAP, DIMENSIONS } from '../types'

interface Props {
  data: ArchiveData
  onClose: () => void
}

// 一"页"的内容:可能是封面、章节扉页、或某个碎片
type Page =
  | { kind: 'cover' }
  | { kind: 'chapter'; year: string; count: number; index: number }
  | { kind: 'fragment'; fragment: Fragment; year: string }
  | { kind: 'end'; total: number }

// 阅读模式 —— 把一个人当成一本书来翻阅
// 章节 = 人生的年份(有大事的年份优先成章);页 = 碎片
export function ReadingMode({ data, onClose }: Props) {
  const pages = useMemo<Page[]>(() => {
    const withDate = data.fragments.filter(f => f.date).sort((a, b) => (a.date < b.date ? -1 : 1))
    const noDate = data.fragments.filter(f => !f.date)

    // 按年份分章
    const byYear = new Map<string, Fragment[]>()
    for (const f of withDate) {
      const y = f.date.slice(0, 4) || '未知'
      if (!byYear.has(y)) byYear.set(y, [])
      byYear.get(y)!.push(f)
    }
    if (noDate.length) byYear.set('未标注年代', noDate)

    const result: Page[] = [{ kind: 'cover' }]
    let chapterIndex = 0
    for (const [year, items] of byYear) {
      chapterIndex++
      result.push({ kind: 'chapter', year, count: items.length, index: chapterIndex })
      // 大事优先排在章节前面
      const sorted = [...items].sort((a, b) => Number(!!b.isMilestone) - Number(!!a.isMilestone))
      for (const f of sorted) result.push({ kind: 'fragment', fragment: f, year })
    }
    result.push({ kind: 'end', total: data.fragments.length })
    return result
  }, [data])

  const [idx, setIdx] = useState(0)
  const [flip, setFlip] = useState<'next' | 'prev' | null>(null)
  const total = pages.length

  const go = (dir: 'next' | 'prev') => {
    setIdx(i => {
      const next = dir === 'next' ? Math.min(i + 1, total - 1) : Math.max(i - 1, 0)
      if (next !== i) setFlip(dir)
      return next
    })
  }

  // 键盘导航
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go('next') }
      else if (e.key === 'ArrowLeft') go('prev')
      else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [total])

  useEffect(() => {
    if (!flip) return
    const t = setTimeout(() => setFlip(null), 480)
    return () => clearTimeout(t)
  }, [flip])

  // 目录:所有章节页
  const chapters = pages
    .map((p, i) => ({ p, i }))
    .filter(x => x.p.kind === 'chapter') as { p: Extract<Page, { kind: 'chapter' }>; i: number }[]

  const page = pages[idx]
  const progress = total > 1 ? (idx / (total - 1)) * 100 : 0

  return (
    <div className="reader-overlay">
      <div className="reader-topbar">
        <button className="reader-close" onClick={onClose}>✕ 退出阅读</button>
        <div className="reader-title">
          《{data.owner ? data.owner + '的人生之书' : '一个人的人生之书'}》
        </div>
        <div className="reader-page-num">{idx + 1} / {total}</div>
      </div>

      <div className="reader-stage">
        {/* 左侧目录 */}
        <nav className="reader-toc">
          <div className="toc-title">目录</div>
          <button
            className={'toc-item' + (page.kind === 'cover' ? ' active' : '')}
            onClick={() => { setIdx(0); setFlip('prev') }}
          >封面</button>
          {chapters.map(c => (
            <button
              key={c.i}
              className={'toc-item' + (idx >= c.i && idx < (chapters.find(x => x.i > c.i)?.i ?? total) ? ' active' : '')}
              onClick={() => { setIdx(c.i); setFlip('next') }}
            >
              <span className="toc-ch">第{c.p.index}章</span> {c.p.year}
              <em>{c.p.count}</em>
            </button>
          ))}
        </nav>

        {/* 书本 */}
        <div className="book-wrap">
          <div className={'book-page' + (flip ? ' flip-' + flip : '')} key={idx}>
            <PageContent page={page} owner={data.owner} />
          </div>

          {/* 翻页热区 */}
          {idx > 0 && (
            <button className="page-nav prev" onClick={() => go('prev')} title="上一页 (←)">‹</button>
          )}
          {idx < total - 1 && (
            <button className="page-nav next" onClick={() => go('next')} title="下一页 (→ / 空格)">›</button>
          )}
        </div>
      </div>

      <div className="reader-progress">
        <div className="reader-progress-fill" style={{ width: progress + '%' }} />
      </div>
      <div className="reader-hint">← → 翻页 · 空格前进 · Esc 退出</div>
    </div>
  )
}

function PageContent({ page, owner }: { page: Page; owner: string }) {
  if (page.kind === 'cover') {
    return (
      <div className="pg pg-cover">
        <div className="cover-frame">
          <div className="cover-mark">冊</div>
          <h1>{owner || '一个人'}<span>的人生之书</span></h1>
          <p className="cover-sub">Life Archive</p>
          <div className="cover-line" />
          <p className="cover-quote">
            在社会里摸爬滚打的每一年,<br />都成了这本书里厚重的一页。
          </p>
        </div>
      </div>
    )
  }

  if (page.kind === 'chapter') {
    return (
      <div className="pg pg-chapter">
        <div className="ch-index">第 {page.index} 章</div>
        <div className="ch-year">{page.year}</div>
        <div className="ch-count">这一年,留下了 {page.count} 段记忆</div>
      </div>
    )
  }

  if (page.kind === 'end') {
    return (
      <div className="pg pg-end">
        <div className="end-mark">✦</div>
        <h2>未完待续</h2>
        <p>这本书还在书写。<br />共 {page.total} 段记忆,而故事仍在继续……</p>
      </div>
    )
  }

  // fragment 页
  const f = page.fragment
  const meta = DIMENSION_MAP[f.dimension]
  const moodEmoji = f.mood ? ['😔', '😕', '😐', '🙂', '✨'][f.mood - 1] : ''
  return (
    <div className="pg pg-frag">
      <div className="pg-frag-head">
        <span className="pg-dim" style={{ color: meta.color }}>{meta.emoji} {meta.label}</span>
        {f.date && <span className="pg-date">{f.date}</span>}
        {f.isMilestone && <span className="pg-badge">⭐ 人生大事</span>}
        {f.turning && <span className="pg-badge turning">🔀 转折</span>}
        {moodEmoji && <span className="pg-mood">{moodEmoji}</span>}
      </div>
      {f.title && <h2 className="pg-title">{f.title}</h2>}
      <div className="pg-body">
        {f.content.split('\n').map((line, i) => <p key={i}>{line || '\u00A0'}</p>)}
      </div>
      {f.tags.length > 0 && (
        <div className="pg-tags">
          {f.tags.map(t => <span key={t} className="tag">#{t}</span>)}
        </div>
      )}
    </div>
  )
}
