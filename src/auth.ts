// ============================================================
// 多账号 —— 本机账号体系
//
// 设计取舍(纯前端应用,无后端):
//   · 账号表与密码哈希存在本机 localStorage,数据永不上云;
//   · 每个账号拥有独立的存储命名空间,互不可见(storage.ts / llm.ts 均按作用域取 key);
//   · 注册只校验邮箱"格式",不做真实性校验(不发验证邮件、不需要收件);
//   · 邮箱统一转小写,避免 Alice@x.com 与 alice@x.com 变成两个账号造成数据错位;
//   · 密码加盐迭代哈希存储,不存明文(见 crypto.ts 的定位说明);
//   · 本机没有找回密码能力 —— 忘记密码等于打不开那份史册,请务必导出备份。
// ============================================================
import { DEFAULT_ITERATIONS, deriveHash, randomSalt, sameHash } from './crypto'
import { claimLegacyData, uid } from './storage'

const ACCOUNTS_KEY = 'life-archive:accounts'
const SESSION_KEY = 'life-archive:session'

export const SESSION_TTL = 30 * 24 * 3600 * 1000 // 30 天免登录
export const PASSWORD_MIN = 6
export const PASSWORD_MAX = 64
const EMAIL_MAX = 254

interface AccountRecord {
  id: string
  email: string
  salt: string
  hash: string
  iterations: number
  createdAt: number
  lastLoginAt: number
}

/** 对外暴露的账号信息:绝不包含盐与哈希 */
export interface Account {
  id: string
  email: string
  createdAt: number
}

interface Session {
  accountId: string
  issuedAt: number
}

// ---------- 邮箱与密码规则 ----------

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/**
 * 只做"格式"校验:local@domain.tld
 * 不做真实性校验,也不查 MX/DNS —— 按要求,格式合法即可注册。
 */
export function isValidEmail(email: string): boolean {
  const e = normalizeEmail(email)
  if (!e || e.length > EMAIL_MAX) return false
  if (/\s/.test(e)) return false
  if (e.includes('..')) return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)
}

// ---------- 账号表读写 ----------

function readAccounts(): AccountRecord[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as AccountRecord[]) : []
  } catch {
    return []
  }
}

function writeAccounts(list: AccountRecord[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list))
  } catch {
    throw new Error('浏览器拒绝了本地存储写入（可能开了隐私模式或存储已满），无法保存账号')
  }
}

function toPublic(rec: AccountRecord): Account {
  return { id: rec.id, email: rec.email, createdAt: rec.createdAt }
}

/** 本机已有账号数(仅用于登录页提示,不泄露任何密码信息) */
export function accountCount(): number {
  return readAccounts().length
}

// ---------- 会话 ----------

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (!raw) return null
    const s = JSON.parse(raw) as Session
    if (!s?.accountId || typeof s.issuedAt !== 'number') return null
    if (Date.now() - s.issuedAt > SESSION_TTL) return null
    return s
  } catch {
    return null
  }
}

function writeSession(accountId: string): void {
  const s: Session = { accountId, issuedAt: Date.now() }
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(s))
  } catch {
    /* 存不了会话就当本次登录有效,刷新后需重新登录 */
  }
}

/** 当前登录账号;无有效会话返回 null。会话过期会顺手清理 */
export function currentAccount(): Account | null {
  const s = readSession()
  if (!s) {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
  const rec = readAccounts().find(a => a.id === s.accountId)
  if (!rec) {
    localStorage.removeItem(SESSION_KEY)
    return null
  }
  return toPublic(rec)
}

/**
 * 退出登录:只清会话,不碰任何账号数据。
 * 数据按账号各自留在 localStorage 里,下次登录原样回来。
 */
export function signOut(): void {
  localStorage.removeItem(SESSION_KEY)
}

/** 密码哈希计算较重(约 100ms),让出一帧以便先渲染"处理中" */
const yieldFrame = () => new Promise<void>(r => setTimeout(r, 16))

// ---------- 注册 / 登录 ----------

export async function register(email: string, password: string, password2: string): Promise<Account> {
  const e = normalizeEmail(email)
  if (!isValidEmail(e)) throw new Error('邮箱格式不正确,请填写形如 name@example.com 的地址')
  if (password.length < PASSWORD_MIN) throw new Error(`密码至少 ${PASSWORD_MIN} 位`)
  if (password.length > PASSWORD_MAX) throw new Error(`密码最多 ${PASSWORD_MAX} 位`)
  if (password !== password2) throw new Error('两次输入的密码不一致')

  const list = readAccounts()
  if (list.some(a => a.email === e)) throw new Error('这个邮箱已经注册过了,直接登录即可')

  await yieldFrame()
  const salt = randomSalt()
  const rec: AccountRecord = {
    id: uid(),
    email: e,
    salt,
    hash: deriveHash(password, salt, DEFAULT_ITERATIONS),
    iterations: DEFAULT_ITERATIONS,
    createdAt: Date.now(),
    lastLoginAt: Date.now(),
  }
  writeAccounts([...list, rec])
  writeSession(rec.id)
  // 本机第一次出现账号时,把旧版(无账号)遗留数据认领给这个账号
  claimLegacyData(rec.id)
  return toPublic(rec)
}

export async function login(email: string, password: string): Promise<Account> {
  const e = normalizeEmail(email)
  const list = readAccounts()
  const idx = list.findIndex(a => a.email === e)
  // 邮箱不存在与密码错误给同一句提示,避免探明本机有哪些账号
  const wrong = '邮箱或密码不正确'
  if (idx < 0) throw new Error(wrong)

  await yieldFrame()
  const rec = list[idx]
  const hash = deriveHash(password, rec.salt, rec.iterations || DEFAULT_ITERATIONS)
  if (!sameHash(hash, rec.hash)) throw new Error(wrong)

  rec.lastLoginAt = Date.now()
  list[idx] = rec
  writeAccounts(list)
  writeSession(rec.id)
  claimLegacyData(rec.id)
  return toPublic(rec)
}
