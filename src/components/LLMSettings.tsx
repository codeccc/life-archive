import { useState } from 'react'
import { LLMConfig, PRESETS, saveLLMConfig } from '../llm'

interface Props {
  cfg: LLMConfig
  onSave: (cfg: LLMConfig) => void
  onClose: () => void
}

// AI 配置面板 —— 用户自填,仅存本机
export function LLMSettings({ cfg, onSave, onClose }: Props) {
  const [baseURL, setBaseURL] = useState(cfg.baseURL)
  const [apiKey, setApiKey] = useState(cfg.apiKey)
  const [model, setModel] = useState(cfg.model)

  const applyPreset = (p: typeof PRESETS[number]) => {
    setBaseURL(p.baseURL)
    setModel(p.model)
  }

  const save = () => {
    const next = { baseURL: baseURL.trim(), apiKey: apiKey.trim(), model: model.trim() }
    saveLLMConfig(next)
    onSave(next)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>⚙️ AI 配置</h3>
        <p className="modal-sub">兼容 OpenAI 格式的任意服务。Key 仅存本机浏览器,不上传服务器。</p>

        <div className="preset-row">
          {PRESETS.map(p => (
            <button key={p.label} className="preset" onClick={() => applyPreset(p)}>{p.label}</button>
          ))}
        </div>

        <label className="modal-field">
          <span>API 地址 (baseURL)</span>
          <input value={baseURL} onChange={e => setBaseURL(e.target.value)} placeholder="https://api.openai.com/v1" />
        </label>
        <label className="modal-field">
          <span>API Key</span>
          <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-..." />
        </label>
        <label className="modal-field">
          <span>模型名</span>
          <input value={model} onChange={e => setModel(e.target.value)} placeholder="gpt-4o-mini" />
        </label>

        <div className="modal-actions">
          <button className="ghost" onClick={onClose}>取消</button>
          <button className="primary" onClick={save} disabled={!baseURL || !apiKey || !model}>保存</button>
        </div>
      </div>
    </div>
  )
}
