const STORAGE_KEY = 'expense-splitter:data'

export function loadState<T>(fallback: T): T {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function saveState<T>(state: T): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}
