export const PENDING_PORTFOLIO_URL_KEY = 'recentjobs:pending_portfolio_url'

export function normalizePortfolioUrl(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

export function isValidPortfolioUrl(value: string): boolean {
  const normalized = normalizePortfolioUrl(value)
  if (!normalized) return false
  try {
    const parsed = new URL(normalized)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false
    return parsed.hostname.includes('.') || parsed.hostname === 'localhost'
  } catch {
    return false
  }
}

export function sanitizeRedirectPath(value?: string): string | undefined {
  if (!value) return undefined
  if (!value.startsWith('/') || value.startsWith('//')) return undefined
  return value
}

export function savePendingPortfolioUrl(url: string): void {
  try {
    if (typeof window === 'undefined') return
    const normalized = normalizePortfolioUrl(url)
    if (normalized) {
      window.sessionStorage.setItem(PENDING_PORTFOLIO_URL_KEY, normalized)
    }
  } catch (err) {
    console.error('🔴 Failed to save pending portfolio URL:', err)
  }
}

export function getPendingPortfolioUrl(): string | null {
  try {
    if (typeof window === 'undefined') return null
    return window.sessionStorage.getItem(PENDING_PORTFOLIO_URL_KEY)
  } catch (err) {
    console.error('🔴 Failed to read pending portfolio URL:', err)
    return null
  }
}

export function clearPendingPortfolioUrl(): void {
  try {
    if (typeof window === 'undefined') return
    window.sessionStorage.removeItem(PENDING_PORTFOLIO_URL_KEY)
  } catch (err) {
    console.error('🔴 Failed to clear pending portfolio URL:', err)
  }
}
