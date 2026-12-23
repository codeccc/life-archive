import { FormEvent, useState } from 'react'
import { Account, PASSWORD_MIN, accountCount, login, register } from '../auth'

// ============================================================
// 登录 / 注册门 —— 未登录时整页挡住,数据一律在登录后才加载
// ============================================================
type Mode = 'login' | 'register'

export function AuthGate({ onAuthed }: { onAuthed: (account: Account) => void }) {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [pwd, setPwd] = useState('')
  const [pwd2, setPwd2] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const existing = accountCount()

  const switchMode = (next: Mode) => {
    setMode(next)
    setError('')
    setPwd('')
    setPwd2('')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError('')
    setBusy(true)
    try {
      const account = mode === 'login'
        ? await login(email, pwd)
        : await register(email, pwd, pwd2)
      onAuthed(account) // 成功后本组件会被卸载
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  const canSubmit = email.trim() !== '' && pwd.length >= PASSWORD_MIN && !busy
    && (mode === 'login' || pwd2 !== '')

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="brand-mark">冊</div>
          <div>
            <h1>人生史册</h1>
            <p className="brand-sub">Life Archive</p>
          </div>
        </div>

        <div className="auth-tabs">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => switchMode('login')}
          >
            登录
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'active' : ''}
            onClick={() => switchMode('register')}
          >
            注册
          </button>
        </div>

        <form className="auth-form" onSubmit={submit}>
          <label>
            <span>邮箱</span>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="username"
              autoFocus
              spellCheck={false}
            />
          </label>

          <label>
            <span>密码</span>
            <input
              type="password"
              value={pwd}
              onChange={e => setPwd(e.target.value)}
              placeholder={`至少 ${PASSWORD_MIN} 位`}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>

          {mode === 'register' && (
            <label>
              <span>再输一遍密码</span>
              <input
                type="password"
                value={pwd2}
                onChange={e => setPwd2(e.target.value)}
                placeholder="两次必须一致"
                autoComplete="new-password"
              />
            </label>
          )}

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="auth-submit" disabled={!canSubmit}>
            {busy ? '处理中…' : mode === 'login' ? '进入我的史册' : '创建账号并开始'}
          </button>
        </form>

        <p className="auth-hint">
          {mode === 'register'
            ? '注册只校验邮箱格式,不发验证邮件、不校验真实性 —— 填个你能记住的地址即可。'
            : existing > 0
              ? `本机已有 ${existing} 个史册账号,登录后只加载属于你自己的那一份。`
              : '本机还没有账号,先注册一个吧。'}
        </p>

        <p className="auth-note">
          🔒 账号与记录都只存在这台电脑的浏览器里,不上传服务器、也无法在别的设备登录。
          本机没有找回密码功能,请牢记密码并定期「导出备份」。
        </p>
      </div>
    </div>
  )
}
