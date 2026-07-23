import { useState } from 'react'
import { Dimension, DIMENSIONS, DIMENSION_MAP, Fragment } from '../types'
import { LIFE_STAGES, LifeNode, buildScaffold } from '../lifeNodes'

interface Props {
  editing: Fragment | null
  newFragment: (d: Dimension) => Fragment
  onSave: (f: Fragment) => void
  onCancelEdit: () => void
}

// 碎片快速录入 —— 降低门槛是第一要务:先选维度,再写一句话即可
export function Capture({ editing, newFragment, onSave, onCancelEdit }: Props) {
  const [dim, setDim] = useState<Dimension>(editing?.dimension ?? 'experience')
  const [title, setTitle] = useState(editing?.title ?? '')
  const [content, setContent] = useState(editing?.content ?? '')
  const [date, setDate] = useState(editing?.date ?? '')
  const [tagsInput, setTagsInput] = useState(editing?.tags.join(', ') ?? '')
  const [mood, setMood] = useState<number | undefined>(editing?.mood)
  const [isMilestone, setIsMilestone] = useState<boolean>(editing?.isMilestone ?? false)
  const [turning, setTurning] = useState<boolean>(editing?.turning ?? false)
  const [justSaved, setJustSaved] = useState(false)
  const [showNodes, setShowNodes] = useState(false)
  const [activeNodeKey, setActiveNodeKey] = useState<string | null>(null)

  const meta = DIMENSION_MAP[dim]
  const isEdit = !!editing

  // 套用一个通用人生节点模板
  const applyNode = (node: LifeNode) => {
    setDim(node.dimension)
    setTitle(node.titleTpl)
    setContent(prev => (prev.trim() ? prev + '\n\n' : '') + buildScaffold(node))
    setTagsInput(prevTags => {
      const cur = prevTags.split(/[,，]/).map(t => t.trim()).filter(Boolean)
      const merged = Array.from(new Set([...cur, ...node.tags]))
      return merged.join(', ')
    })
    setIsMilestone(node.milestone)
    setTurning(!!node.turning)
    setActiveNodeKey(node.key)
    setShowNodes(false)
  }

  const reset = () => {
    setTitle(''); setContent(''); setDate(''); setTagsInput(''); setMood(undefined)
    setIsMilestone(false); setTurning(false); setActiveNodeKey(null)
  }

  const handleSave = () => {
    if (!content.trim() && !title.trim()) return
    const base = editing ?? newFragment(dim)
    const frag: Fragment = {
      ...base,
      dimension: dim,
      title: title.trim(),
      content: content.trim(),
      date: date.trim(),
      mood,
      isMilestone,
      turning: isMilestone ? turning : false,
      tags: tagsInput.split(/[,，]/).map(t => t.trim()).filter(Boolean),
      updatedAt: Date.now(),
    }
    onSave(frag)
    if (!isEdit) {
      reset()
      setJustSaved(true)
      setTimeout(() => setJustSaved(false), 1800)
    }
  }

  return (
    <div className="capture">
      <header className="view-head">
        <h2>{isEdit ? '编辑碎片' : '记一笔'}</h2>
        <p className="view-sub">
          {isEdit ? '修改这段记忆' : '碎片不必完整。先记下来,日后再回来补全、串联。'}
        </p>
      </header>

      {!isEdit && (
        <div className="node-panel">
          <button className="node-entry" onClick={() => setShowNodes(s => !s)}>
            🧭 从人生节点开始 {showNodes ? '▲' : '▼'}
            <span className="node-entry-sub">出生 · 上学 · 毕业 · 工作 · 结婚……照着填</span>
          </button>
          {showNodes && (
            <div className="node-stages">
              {LIFE_STAGES.map(stage => (
                <div key={stage.stage} className="node-stage">
                  <div className="node-stage-name">{stage.stage}</div>
                  <div className="node-chips">
                    {stage.nodes.map(node => (
                      <button
                        key={node.key}
                        className={'node-chip' + (activeNodeKey === node.key ? ' on' : '')}
                        onClick={() => applyNode(node)}
                        title={node.prompts.join(' / ')}
                      >
                        {node.emoji} {node.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="dim-picker">
        {DIMENSIONS.map(d => (
          <button
            key={d.key}
            className={'dim-chip' + (dim === d.key ? ' selected' : '')}
            style={dim === d.key ? { borderColor: d.color, background: d.color + '18', color: d.color } : {}}
            onClick={() => setDim(d.key)}
          >
            <span>{d.emoji}</span> {d.label}
          </button>
        ))}
      </div>

      <div className="capture-hint" style={{ borderColor: meta.color + '55' }}>
        <span style={{ fontSize: 20 }}>{meta.emoji}</span>
        <span>{meta.hint}</span>
      </div>

      <input
        className="capture-title"
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="一句话标题(可留空)"
      />

      <textarea
        className="capture-content"
        value={content}
        onChange={e => setContent(e.target.value)}
        placeholder="写下这个碎片…可以是一件事、一个感受、一段回忆。支持多行。"
        rows={7}
        autoFocus
      />

      <div className="capture-meta">
        <div className="field">
          <label>发生时间</label>
          <input
            value={date}
            onChange={e => setDate(e.target.value)}
            placeholder="如 2015 / 2015-06 / 2015-06-20"
          />
        </div>
        <div className="field">
          <label>标签(逗号分隔)</label>
          <input
            value={tagsInput}
            onChange={e => setTagsInput(e.target.value)}
            placeholder="如 创业, 张三, 深圳"
          />
        </div>
        <div className="field">
          <label>此刻回望</label>
          <div className="mood-row">
            {[1, 2, 3, 4, 5].map(m => (
              <button
                key={m}
                className={'mood' + (mood === m ? ' on' : '')}
                onClick={() => setMood(mood === m ? undefined : m)}
                title={['很艰难', '低谷', '平静', '不错', '闪光'][m - 1]}
              >
                {['😔', '😕', '😐', '🙂', '✨'][m - 1]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="milestone-toggle">
        <label className="switch-line">
          <input type="checkbox" checked={isMilestone} onChange={e => setIsMilestone(e.target.checked)} />
          <span>⭐ 标为<b>人生大事</b> —— 会出现在左侧足迹画布上</span>
        </label>
        {isMilestone && (
          <label className="switch-line sub">
            <input type="checkbox" checked={turning} onChange={e => setTurning(e.target.checked)} />
            <span>🔀 这是一个<b>转折点</b>(人生方向的改变),画布上重点标记</span>
          </label>
        )}
      </div>

      <div className="capture-actions">
        <button className="primary" onClick={handleSave} style={{ background: meta.color }}>
          {isEdit ? '保存修改' : '沉淀这一笔'}
        </button>
        {isEdit && (
          <button className="ghost" onClick={onCancelEdit}>取消</button>
        )}
        {justSaved && <span className="saved-toast">已沉淀 ✓ 继续下一笔</span>}
      </div>
    </div>
  )
}
