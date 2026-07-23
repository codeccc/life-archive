import { useMemo } from 'react'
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

// 人生足迹画布 —— 一棵向上生长的树
// 时间自下(根/过去)向上(新枝/当下)。人生大事是主干节点,
// 转折点让主干拐弯并偏向一侧,像树在重大节点长出新枝。
export function MilestoneCanvas({ fragments, onSelect, selectedId }: Props) {
  const { nodes, width, height, path } = useMemo(() => {
    // 只取标记为"人生大事"的碎片,按时间升序(老→新)
    const milestones = fragments
      .filter(f => f.isMilestone && f.date)
      .sort((a, b) => (a.date < b.date ? -1 : 1))

    const GAP = 96           // 节点纵向间距
    const PAD_TOP = 70       // 顶部留白(树梢 + 当下标)
    const PAD_BOTTOM = 60    // 底部留白(树根)
    const CX = 150           // 主干中心 x
    const AMP = 40           // 转折偏移幅度(收窄,给标签留空间)
    const W = 300

    const n = milestones.length
    const H = Math.max(420, PAD_TOP + PAD_BOTTOM + Math.max(0, n - 1) * GAP)

    // 自底向上排布:最老的在最下(y 大),最新的在最上(y 小)
    let side = 0
    const nodes: Node[] = milestones.map((f, i) => {
      // 每遇到一个转折点,主干摆向另一侧
      if (f.turning) side = side === 0 ? 1 : -side
      const y = H - PAD_BOTTOM - i * GAP
      const x = CX + side * AMP
      return { f, x, y, side }
    })

    // 生成主干路径(平滑曲线连接各节点,从根到梢)
    let path = ''
    if (nodes.length > 0) {
      // 根部起点(主干中心,画布最底)
      path = `M ${CX} ${H - PAD_BOTTOM + 40}`
      let prev = { x: CX, y: H - PAD_BOTTOM + 40 }
      for (const nd of nodes) {
        const midY = (prev.y + nd.y) / 2
        path += ` C ${prev.x} ${midY}, ${nd.x} ${midY}, ${nd.x} ${nd.y}`
        prev = { x: nd.x, y: nd.y }
      }
      // 树梢:继续向上延伸一小段(未来还在生长)
      path += ` C ${prev.x} ${prev.y - 30}, ${CX} ${prev.y - 40}, ${CX} ${PAD_TOP - 30}`
    }

    return { nodes, width: W, height: H, path }
  }, [fragments])

  const hasData = nodes.length > 0

  return (
    <div className="canvas-scroll">
      {!hasData ? (
        <div className="canvas-empty">
          <div className="sprout">🌱</div>
          <p>你的人生之树尚未发芽</p>
          <span>在「记一笔」里勾选<b>⭐ 人生大事</b>,<br />重要节点就会在这里生长成树。</span>
        </div>
      ) : (
        <svg width={width} height={height} className="tree-svg" viewBox={`0 0 ${width} ${height}`}>
          <defs>
            <linearGradient id="trunk" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#8c6d51" />
              <stop offset="100%" stopColor="#c9a878" />
            </linearGradient>
          </defs>

          {/* 树干 */}
          <path d={path} className="trunk" fill="none" stroke="url(#trunk)" />

          {/* "当下"标记(树梢) */}
          <text x={150} y={26} className="tip-label" textAnchor="middle">当下 ✦</text>
          <circle cx={150} cy={38} r={4} className="tip-dot" />

          {/* 节点 */}
          {nodes.map(nd => {
            const meta = DIMENSION_MAP[nd.f.dimension]
            const selected = nd.f.id === selectedId
            const labelLeft = nd.side < 0
            const year = nd.f.date.slice(0, 4)
            return (
              <g
                key={nd.f.id}
                className={'tree-node' + (selected ? ' selected' : '') + (nd.f.turning ? ' turning' : '')}
                onClick={() => onSelect(nd.f)}
                transform={`translate(${nd.x}, ${nd.y})`}
              >
                {/* 转折点外圈光环 */}
                {nd.f.turning && <circle r={13} className="turning-ring" />}
                <circle r={nd.f.turning ? 8 : 6} fill={meta.color} className="node-dot" />
                {/* 年份 */}
                <text
                  className="node-year"
                  x={labelLeft ? -16 : 16}
                  y={-6}
                  textAnchor={labelLeft ? 'end' : 'start'}
                >{year}</text>
                {/* 标题 */}
                <text
                  className="node-title"
                  x={labelLeft ? -16 : 16}
                  y={11}
                  textAnchor={labelLeft ? 'end' : 'start'}
                >
                  {(nd.f.title || nd.f.content).slice(0, 10)}
                  {(nd.f.title || nd.f.content).length > 10 ? '…' : ''}
                </text>
              </g>
            )
          })}

          {/* 树根标记 */}
          <text x={150} y={height - 12} className="root-label" textAnchor="middle">起点 · 过去</text>
        </svg>
      )}
    </div>
  )
}
