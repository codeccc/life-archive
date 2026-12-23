// ============================================================
// 存储层 —— 数据主权在用户手里
// 多账号:数据存 localStorage,按账号 id 分命名空间(永不串号)
// 未来可平滑替换为文件系统 / 数据库 / 云同步
// ============================================================
import { ArchiveData, CURRENT_VERSION, Fragment } from './types'
import { scopedKey } from './scope'

// 基础 key,实际读写时按当前账号拼成 `life-archive:data:<账号id>`
const DATA_KEY = 'life-archive:data'
// 旧版(单账号时代)的无主数据 key,首次注册/登录时被认领
const LEGACY_KEY = DATA_KEY

const emptyData = (): ArchiveData => ({
  version: CURRENT_VERSION,
  owner: '',
  fragments: [],
})

// 历史遗留清理:早期版本曾把示例人物(id 为 s01~s31)合并进真实数据并持久化,
// 导致用户数据里混入示例。启动时剔除这些遗留示例碎片,保证数据隔离。
const SAMPLE_ID = /^s\d{2}$/
function stripLegacySample(data: ArchiveData): ArchiveData {
  const cleaned = data.fragments.filter(f => !SAMPLE_ID.test(f.id))
  return cleaned.length === data.fragments.length ? data : { ...data, fragments: cleaned }
}

/**
 * 旧版无账号时期的数据(`life-archive:data`)认领给指定账号。
 *
 * 只做一次:认领后把旧 key 改名成不可识别的备份 key 并删除原 key,
 * 因此后注册的账号绝不会再拿到同一份旧数据(这正是"串号"的典型来源)。
 * 备份保留在本机,怕丢可自行导出。
 */
export function claimLegacyData(accountId: string): void {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(LEGACY_KEY)
  } catch {
    return
  }
  if (!raw) return
  const ownKey = `${DATA_KEY}:${accountId}`
  try {
    if (!localStorage.getItem(ownKey)) localStorage.setItem(ownKey, raw)
    localStorage.setItem(`${LEGACY_KEY}:legacy-backup-${Date.now()}`, raw)
    localStorage.removeItem(LEGACY_KEY)
  } catch {
    /* 配额不足等异常:保持原状,不影响登录 */
  }
}

export function loadData(): ArchiveData {
  try {
    const raw = localStorage.getItem(scopedKey(DATA_KEY))
    if (!raw) return emptyData()
    const parsed = JSON.parse(raw) as ArchiveData
    if (!parsed.fragments) return emptyData()
    const cleaned = stripLegacySample(parsed)
    if (cleaned !== parsed) saveData(cleaned) // 顺手把清理结果落盘,一次性迁移
    return cleaned
  } catch {
    return emptyData()
  }
}

export function saveData(data: ArchiveData): void {
  try {
    localStorage.setItem(scopedKey(DATA_KEY), JSON.stringify(data))
  } catch {
    /* 写满时静默失败,避免整页崩掉;用户可导出备份后清理 */
  }
}

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

// 导出为 JSON 文件下载 —— 数据主权
export function exportData(data: ArchiveData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const stamp = new Date().toISOString().slice(0, 10)
  a.href = url
  a.download = `life-archive-${data.owner || 'me'}-${stamp}.json`
  a.click()
  URL.revokeObjectURL(url)
}

// 从 JSON 文件导入(合并或覆盖)
export function importData(file: File): Promise<ArchiveData> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as ArchiveData
        if (!Array.isArray(parsed.fragments)) throw new Error('文件格式不正确')
        resolve(parsed)
      } catch (e) {
        reject(e)
      }
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file)
  })
}

// 合并两份数据(按 id 去重,导入用)
export function mergeData(base: ArchiveData, incoming: ArchiveData): ArchiveData {
  const map = new Map<string, Fragment>()
  for (const f of base.fragments) map.set(f.id, f)
  for (const f of incoming.fragments) {
    const existing = map.get(f.id)
    if (!existing || f.updatedAt > existing.updatedAt) map.set(f.id, f)
  }
  return {
    version: CURRENT_VERSION,
    owner: incoming.owner || base.owner,
    fragments: Array.from(map.values()),
  }
}
