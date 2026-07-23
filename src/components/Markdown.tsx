import { useMemo } from 'react'
import { marked } from 'marked'

marked.setOptions({ breaks: true, gfm: true })

// 轻量 Markdown 渲染:支持代码块、列表、粗体、链接、引用等
// 用于对话消息(用户 + AI)的富文本展示
export function Markdown({ text }: { text: string }) {
  const html = useMemo(() => {
    try {
      return marked.parse(text, { async: false }) as string
    } catch {
      return text
    }
  }, [text])
  return <div className="md" dangerouslySetInnerHTML={{ __html: html }} />
}
