// ============================================================
// 存储作用域 —— 当前登录账号决定数据的读写命名空间
//
// 所有按账号隔离的本地数据 key 都经由 scopedKey() 生成,
// 避免任何一处漏改导致账号之间串号。
// 登录 / 切换账号时由 App 外壳调用 setStorageScope()。
// ============================================================

let currentId = ''

export function setStorageScope(accountId: string): void {
  currentId = accountId
}

export function getStorageScope(): string {
  if (!currentId) throw new Error('存储作用域未初始化:未登录时不应读取账号数据')
  return currentId
}

/**
 * 生成账号作用域内的 localStorage key。
 * base 例:'life-archive:data' → 'life-archive:data:<accountId>'
 */
export function scopedKey(base: string): string {
  return `${base}:${getStorageScope()}`
}
