// ============================================================
// LLM 层 —— 纯前端直连,用户自填 API 配置
// 兼容 OpenAI Chat Completions 格式(覆盖 OpenAI / 兼容代理 / 国内模型 / 本地 ollama)
// Key 与配置仅存本机 localStorage,不经任何服务器中转
// ============================================================
import { Dimension, DIMENSIONS } from './types'
import { scopedKey } from './scope'

export interface LLMConfig {
  baseURL: string   // 如 https://api.openai.com/v1
  apiKey: string
  model: string     // 如 gpt-4o-mini
}

// 每个账号各自一份配置(含 API Key),互不可见
const CFG_KEY = 'life-archive:llm'

export function loadLLMConfig(): LLMConfig {
  try {
    const raw = localStorage.getItem(scopedKey(CFG_KEY))
    if (raw) return JSON.parse(raw)
  } catch { /* ignore */ }
  return { baseURL: '', apiKey: '', model: '' }
}

export function saveLLMConfig(cfg: LLMConfig): void {
  try {
    localStorage.setItem(scopedKey(CFG_KEY), JSON.stringify(cfg))
  } catch { /* ignore */ }
}

export function isConfigured(cfg: LLMConfig): boolean {
  return !!(cfg.baseURL && cfg.apiKey && cfg.model)
}

// 常见服务预设,方便用户一键填充 baseURL
export const PRESETS: { label: string; baseURL: string; model: string }[] = [
  { label: 'OpenAI', baseURL: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { label: 'DeepSeek', baseURL: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { label: '方舟 Coding Plan', baseURL: 'https://ark.cn-beijing.volces.com/api/coding/v3', model: 'ark-code-latest' },
  { label: '通义千问(阿里)', baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
  { label: '智谱 GLM', baseURL: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
  { label: '本地 Ollama', baseURL: 'http://localhost:11434/v1', model: 'qwen2.5' },
]

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  tool_call_id?: string
  tool_calls?: any[]
}

// AI 提取出的一条待入库碎片(未落库)
export interface ExtractedFragment {
  dimension: Dimension
  title: string
  content: string
  tags: string[]
  date: string
  isMilestone: boolean
  turning: boolean
}

const dimList = DIMENSIONS.map(d => `${d.key}(${d.label})`).join('、')

export const SYSTEM_PROMPT = `你是"人生史册"的记录助手。用户会用聊天的方式,自然地讲述自己的人生经历、感受、经验、关系等。
你的任务:
1. 像一个温暖、好奇的倾听者,用简短的追问帮助用户把回忆讲清楚(时间、地点、人物、感受、这件事的意义)。
2. 当用户讲述的信息足够构成一段值得记录的"人生碎片"时,在你的回复末尾追加一个 JSON 代码块保存它(可一次多条)。格式严格如下:
\`\`\`life-archive
{"fragments":[{"dimension":"维度key","title":"一句话标题","content":"正文,第一人称,忠于用户原话","tags":["标签1","标签2"],"date":"YYYY或YYYY-MM或空","isMilestone":true,"turning":false}]}
\`\`\`
3. 只有确实有值得记录的内容时才输出 JSON 块;纯闲聊/追问时不要输出。JSON 块之外正常用中文对话。
4. 不要编造用户没说的信息;date 用户没说就留空字符串。语气亲切,简短不啰嗦。

维度 key 只能取: ${dimList}。`

export interface ChatResult {
  reply: string
  extracted: ExtractedFragment[]
}

const DIM_KEYS = new Set(DIMENSIONS.map(d => d.key))

// 规范化一条提取结果
function normalize(f: any): ExtractedFragment | null {
  if (!f || !DIM_KEYS.has(f.dimension)) return null
  return {
    dimension: f.dimension,
    title: f.title || '',
    content: f.content || '',
    tags: Array.isArray(f.tags) ? f.tags.map(String) : [],
    date: f.date || '',
    isMilestone: !!f.isMilestone,
    turning: !!f.turning,
  }
}

// 从回复正文里解析 ```life-archive {json} ``` 代码块,返回提取结果 + 去掉代码块后的干净文本
function parseFence(text: string): { extracted: ExtractedFragment[]; clean: string } {
  const extracted: ExtractedFragment[] = []
  // 兼容 ```life-archive / ```json / ``` 包裹
  const re = /```(?:life-archive|json)?\s*(\{[\s\S]*?\})\s*```/g
  let clean = text
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    try {
      const obj = JSON.parse(m[1])
      const frags = obj.fragments ?? (obj.dimension ? [obj] : [])
      for (const f of frags) { const n = normalize(f); if (n) extracted.push(n) }
      if (extracted.length) clean = clean.replace(m[0], '')
    } catch { /* 非目标 JSON,忽略 */ }
  }
  return { extracted, clean: clean.trim() }
}

// 发起一次对话调用,返回助手回复 + 本轮提取到的碎片
// 双模式提取:优先解析回复正文里的 JSON 代码块(所有模型通用),
// 同时兼容支持 function calling 的模型返回的 tool_calls。
// 开发环境下,把方舟 coding plan 的 host 改写为同源代理路径,绕过浏览器 CORS。
// (方舟不返回跨域头,浏览器直连会 Failed to fetch;Vite dev server 的 /ark-proxy 转发解决。)
// 生产部署若仍需方舟,需自行架设同源反向代理并把 baseURL 指向它。
function resolveEndpoint(baseURL: string): string {
  const url = baseURL.replace(/\/$/, '')
  if (import.meta.env.DEV && url.includes('ark.cn-beijing.volces.com')) {
    return url.replace(/^https?:\/\/ark\.cn-beijing\.volces\.com/, '/ark-proxy')
  }
  return url
}

export async function chat(cfg: LLMConfig, messages: ChatMessage[]): Promise<ChatResult> {
  const res = await fetch(`${resolveEndpoint(cfg.baseURL)}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.apiKey}`,
    },
    body: JSON.stringify({
      model: cfg.model,
      messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...messages],
      temperature: 0.7,
    }),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API 调用失败 (${res.status}): ${text.slice(0, 200)}`)
  }

  const data = await res.json()
  const msg = data.choices?.[0]?.message ?? {}
  const extracted: ExtractedFragment[] = []

  // 模式一:tool_calls(支持 function calling 的模型)
  for (const call of msg.tool_calls ?? []) {
    if (call.function?.name !== 'save_fragments') continue
    try {
      const args = JSON.parse(call.function.arguments || '{}')
      for (const f of args.fragments ?? []) { const n = normalize(f); if (n) extracted.push(n) }
    } catch { /* 忽略 */ }
  }

  // 模式二:回复正文里的 JSON 代码块(通用,coding plan 等不支持工具的模型走这里)
  let replyText: string = msg.content || ''
  if (!extracted.length) {
    const parsed = parseFence(replyText)
    extracted.push(...parsed.extracted)
    replyText = parsed.clean
  }

  const reply = replyText ||
    (extracted.length ? `我把这 ${extracted.length} 段记忆整理好了,你确认后就能收入史册 ✓` : '嗯,我在听,继续说说看?')

  return { reply, extracted }
}
