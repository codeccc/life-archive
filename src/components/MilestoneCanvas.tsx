import { useMemo, useRef, useState, useCallback, WheelEvent as ReactWheelEvent } from 'react'
import { Fragment, DIMENSION_MAP } from '../types'

interface Props {
  fragments: Fragment[]
  onSelect: (f: Fragment) => void
  selectedId?: string
}

interface Node {
  f: Fragment
  x: number
  y: number
  side: number // -1 左, 0 主干, 1 右
}

interface Transform { x: number; y: number; k: number }

// 人生足迹画布 —— 一棵向上生长的树,可自由拖动 / 缩放
// 时间自下(根/过去)向上(新枝/当下)。人生大事是主干节点,
// 转折点让主干拐弯并偏向一侧,像树在重大节点长出新枝。
export function MilestoneCanvas({ fragments, onSelect, selectedId }: Props) {
  const { nodes, width, height, path } = useMemo(() => {
    const milestones = fragments
      .filter(f => f.isMilestone && f.date)
      .sort((a, b) => (a.date < b.date ? -1 : 1))

    const GAP = 96, PAD_TOP = 70, PAD_BOTTOM = 60, CX = 150, AMP = 40, W = 300
    const n = milestones.length
    const H = Math.max(420, PAD_TOP + PAD_BOTTOM + Math.max(0, n - 1) * GAP)

    let side = 0
    const nodes: Node[] = milestones.map((f, i) => {
      if (f.turning) side = side === 0 ? 1 : -side
      const y = H - PAD_BOTTOM - i * GAP
      return { f, x: CX + side * AMP, y, side }
    })

    let path = ''
    if (nodes.length > 0) {
      path = `M ${CX} ${H - PAD_BOTTOM + 40}`
      let prev = { x: CX, y: H - PAD_BOTTOM + 40 }
      for (const nd of nodes) {
        const midY = (prev.y + nd.y) / 2
        path += ` C ${prev.x} ${midY}, ${nd.x} ${midY}, ${nd.x} ${nd.y}`
        prev = { x: nd.x, y: nd.y }
      }
      path += ` C ${prev.x} ${prev.y - 30}, ${CX} ${prev.y - 40}, ${CX} ${PAD_TOP - 30}`
    }

    return { nodes, width: W, height: H, path }
  }, [fragments])

  const hasData = nodes.length > 0

  // ---- 平移 / 缩放 ----
  const [tf, setTf] = useState<Transform>({ x: 0, y: 0, k: 1 })
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null)

  const reset = useCallback(() => setTf({ x: 0, y: 0, k: 1 }), [])

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { sx: e.clientX, sy: e.clientY, ox: tf.x, oy: tf.y, moved: false }
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true
    setTf(t => ({ ...t, x: d.ox + dx, y: d.oy + dy }))
  }
  const onPointerUp = (e: React.PointerEvent) => {
    ;(e.target as Element).releasePointerCapture?.(e.pointerId)
    drag.current = null
  }

  const onWheel = (e: ReactWheelEvent) => {
    // Ctrl/⌘ + 滚轮 = 缩放;普通滚轮 = 上下滚动画布
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault()
      setTf(t => {
        const factor = e.deltaY < 0 ? 1.02 : 1 / 1.02
        const k = Math.min(3, Math.max(0.4, t.k * factor))
        return { ...t, k }
      })
    } else {
      e.preventDefault()
      setTf(t => ({ ...t, y: t.y - e.deltaY }))
    }
  }

  // 拖动后抑制节点误触发的 click
  const guardClick = (f: Fragment) => {
    if (drag.current?.moved) return
    onSelect(f)
  }

  return (
    <div className="canvas-scroll">
      {!hasData ? (
        <div className="canvas-empty">
          <div className="sprout">🌱</div>
          <p>你的人生之树尚未发芽</p>
          <span>在「记一笔」里勾选<b>⭐ 人生大事</b>,<br />重要节点就会在这里生长成树。</span>
        </div>
      ) : (
        <>
          <div className="canvas-tools">
            <button onClick={() => setTf(t => ({ ...t, k: Math.min(3, t.k * 1.15) }))} title="放大">＋</button>
            <button onClick={() => setTf(t => ({ ...t, k: Math.max(0.4, t.k / 1.15) }))} title="缩小">－</button>
            <button onClick={reset} title="复位">⟳</button>
          </div>
          <svg
            className="tree-svg"
            width="100%" height="100%"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            onWheel={onWheel}
          >
            <defs>
              <linearGradient id="trunk" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#8c6d51" />
                <stop offset="100%" stopColor="#c9a878" />
              </linearGradient>
            </defs>

            <g transform={`translate(${tf.x}, ${tf.y}) scale(${tf.k})`}>
              <path d={path} className="trunk" fill="none" stroke="url(#trunk)" />

              <text x={150} y={26} className="tip-label" textAnchor="middle">当下 ✦</text>
              <circle cx={150} cy={38} r={4} className="tip-dot" />

              {nodes.map(nd => {
                const meta = DIMENSION_MAP[nd.f.dimension]
                const selected = nd.f.id === selectedId
                const labelLeft = nd.side < 0
                const year = nd.f.date.slice(0, 4)
                const label = nd.f.title || nd.f.content
                return (
                  <g
                    key={nd.f.id}
                    className={'tree-node' + (selected ? ' selected' : '') + (nd.f.turning ? ' turning' : '')}
                    onClick={() => guardClick(nd.f)}
                    transform={`translate(${nd.x}, ${nd.y})`}
                  >
                    {nd.f.turning && <circle r={13} className="turning-ring" />}
                    <circle r={nd.f.turning ? 8 : 6} fill={meta.color} className="node-dot" />
                    <text className="node-year" x={labelLeft ? -16 : 16} y={-6} textAnchor={labelLeft ? 'end' : 'start'}>{year}</text>
                    <text className="node-title" x={labelLeft ? -16 : 16} y={11} textAnchor={labelLeft ? 'end' : 'start'}>
                      {label.slice(0, 10)}{label.length > 10 ? '…' : ''}
                    </text>
                  </g>
                )
              })}

              <text x={150} y={height - 12} className="root-label" textAnchor="middle">起点 · 过去</text>
            </g>
          </svg>
          <div className="canvas-hint">拖动平移 · 滚轮上下滚动 · Ctrl+滚轮缩放 · ⟳ 复位</div>
        </>
      )}
    </div>
  )
}
