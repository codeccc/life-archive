import { useEffect, useRef, useState } from 'react'
import { Fragment, DIMENSION_MAP } from '../types'
import {
  ChatMessage, ExtractedFragment, LLMConfig,
  chat, loadLLMConfig, isConfigured,
} from '../llm'
import { LLMSettings } from './LLMSettings'
import { Markdown } from './Markdown'

interface Props {
  onInsert: (frags: ExtractedFragment[]) => void
  newId: () => string
}

interface Bubble {
  role: 'user' | 'assistant'
  text: string
  extracted?: ExtractedFragment[]
  failed?: boolean   // 该用户消息的 AI 回复失败,可重试
}

const WELCOME: Bubble = { role: 'assistant', text:
`你好,我是你的记录助手 📖 我们可以像聊天一样,一点点把你的人生整理成一部个人履历。

你不用有条理地讲,想到哪说到哪就行。比如可以从这些聊起:

· 你现在做什么工作?是怎么一步步走到今天的?
· 求学、第一份工作、转行、创业……有没有哪个节点改变了你的人生轨迹?
· 遇到过哪些重要的人?经历过哪些高光或低谷?
· 有什么一直坚持的爱好,或是想通了的道理?

你每讲一段,我都会帮你整理成一张「碎片卡片」,你确认后就收进史册,慢慢累积成完整的人生履历。

那么——先从最近的事,还是从很久以前讲起?` }

// 会话级内存缓存:切换视图再回来时,临时对话内容不丢失(应用未刷新前有效,不落盘)
const session: { bubbles: Bubble[]; saved: number[] } = { bubbles: [WELCOME], saved: [] }

// 对话录入 —— 像聊天一样讲述人生,AI 提取结构化碎片,用户确认入库
export function ChatView({ onInsert }: Props) {
  const [cfg, setCfg] = useState<LLMConfig>(() => loadLLMConfig())
  const [showSettings, setShowSettings] = useState(false)
  const [bubbles, setBubbles] = useState<Bubble[]>(() => session.bubbles)
  const [input, setInput] = useState('')
  const [quote, setQuote] = useState('')          // 引用的内容
  const [loading, setLoading] = useState(false)
  const [saved, setSaved] = useState<Set<number>>(() => new Set(session.saved)) // 已入库的 bubble 下标
  const [copied, setCopied] = useState<number | null>(null)  // 刚复制的 bubble 下标
  const endRef = useRef<HTMLDivElement>(null)

  // 同步到会话缓存,切走再回来内容还在
  useEffect(() => { session.bubbles = bubbles }, [bubbles])
  useEffect(() => { session.saved = [...saved] }, [saved])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [bubbles, loading])

  const configured = isConfigured(cfg)

  // 向模型请求一轮回复;history 为要发送的完整对话(末条通常是用户消息)
  const runChat = async (history: Bubble[]) => {
    setLoading(true)
    const payload: ChatMessage[] = history
      .filter(b => !b.failed)
      .map(b => ({ role: b.role, content: b.text }))
    try {
      const { reply, extracted } = await chat(cfg, payload)
      setBubbles(bs => bs.map(b => b === history[history.length - 1] ? { ...b, failed: false } : b)
        .concat({ role: 'assistant', text: reply, extracted: extracted.length ? extracted : undefined }))
    } catch (e) {
      // 标记末条用户消息为失败,展示重试按钮
      setBubbles(bs => bs.map(b => b === history[history.length - 1] ? { ...b, failed: true } : b))
      alert('AI 回复失败:' + (e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const send = () => {
    const raw = input.trim()
    if (!raw || loading) return
    if (!configured) { setShowSettings(true); return }
    // 引用内容拼进消息
    const text = quote ? `> ${quote.replace(/\n/g, '\n> ')}\n\n${raw}` : raw
    setInput(''); setQuote('')
    const userBubble: Bubble = { role: 'user', text }
    const next = [...bubbles, userBubble]
    setBubbles(next)
    runChat(next)
  }

  // 重试:从失败的用户消息重新请求(runChat 成功后会清除 failed 标记)
  const retry = (idx: number) => {
    if (loading) return
    runChat(bubbles.slice(0, idx + 1))
  }

  const copyText = async (idx: number, text: string) => {
    try { await navigator.clipboard.writeText(text) } catch { /* ignore */ }
    setCopied(idx)
    setTimeout(() => setCopied(c => c === idx ? null : c), 1500)
  }

  const confirmInsert = (idx: number, frags: ExtractedFragment[]) => {
    onInsert(frags)
    setSaved(s => new Set(s).add(idx))
  }

  return (
    <div className="chat-view">
      <header className="view-head chat-head">
        <div>
          <h2>💬 对话录入</h2>
          <p className="view-sub">像聊天一样讲述,AI 帮你整理成史册碎片</p>
        </div>
        <button className="cfg-btn" onClick={() => setShowSettings(true)}>
          ⚙️ {configured ? cfg.model : '配置 AI'}
        </button>
      </header>

      {!configured && (
        <div className="chat-notice">
          还没配置 AI。点右上角 <b>⚙️ 配置 AI</b> 填入你的 API Key(仅存本机),即可开始对话录入。
        </div>
      )}

      <div className="chat-stream">
        {bubbles.map((b, i) => (
          <div key={i} className={'bubble ' + b.role + (b.failed ? ' failed' : '')}>
            {b.failed && (
              <button className="retry-btn" title="重新发送,让 AI 再试一次" onClick={() => retry(i)}>
                ↻
              </button>
            )}
            <div className="bubble-body">
              <div className="bubble-text"><Markdown text={b.text} /></div>
              {b.extracted && (
                <div className="extract-box">
                  <div className="extract-title">✨ 整理出 {b.extracted.length} 段记忆</div>
                  {b.extracted.map((f, j) => {
                    const meta = DIMENSION_MAP[f.dimension]
                    return (
                      <div key={j} className="extract-card" style={{ borderLeftColor: meta?.color }}>
                        <div className="extract-meta">
                          <span style={{ color: meta?.color }}>{meta?.emoji} {meta?.label}</span>
                          {f.date && <span className="ex-date">{f.date}</span>}
                          {f.isMilestone && <span className="ex-badge">⭐大事</span>}
                          {f.turning && <span className="ex-badge t">🔀转折</span>}
                        </div>
                        {f.title && <div className="extract-h">{f.title}</div>}
                        <div className="extract-c">{f.content}</div>
                        {f.tags.length > 0 && (
                          <div className="extract-tags">{f.tags.map(t => <span key={t}>#{t}</span>)}</div>
                        )}
                      </div>
                    )
                  })}
                  <button
                    className="confirm-btn"
                    disabled={saved.has(i)}
                    onClick={() => confirmInsert(i, b.extracted!)}
                  >
                    {saved.has(i) ? '已收入史册 ✓' : '收入史册'}
                  </button>
                </div>
              )}
              {b.failed && <div className="bubble-fail-hint">发送失败,点左侧 ↻ 重试</div>}
              <div className="bubble-actions">
                <button onClick={() => copyText(i, b.text)}>
                  {copied === i ? <>✓ <span>已复制</span></> : <>⧉ <span>复制</span></>}
                </button>
                <button onClick={() => setQuote(b.text)}>❝ <span>引用</span></button>
              </div>
            </div>
          </div>
        ))}
        {loading && <div className="bubble assistant"><div className="bubble-body"><div className="bubble-text typing">正在思考…</div></div></div>}
        <div ref={endRef} />
      </div>

      <div className="chat-input-bar">
        {quote && (
          <div className="quote-banner">
            <span className="quote-mark">❝</span>
            <span className="quote-text">{quote}</span>
            <button className="quote-clear" title="取消引用" onClick={() => setQuote('')}>✕</button>
          </div>
        )}
        <div className="input-row">
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder={configured ? '说说你的经历…(Enter 发送,Shift+Enter 换行)' : '请先配置 AI'}
            rows={2}
          />
          <button className="send-btn" onClick={send} disabled={loading}>发送</button>
        </div>
      </div>

      {showSettings && (
        <LLMSettings
          cfg={cfg}
          onSave={c => { setCfg(c); setShowSettings(false) }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}
