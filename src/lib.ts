export interface TweetAuthor {
  name: string
  screen_name: string
  avatar: string
  verified: boolean
}

export interface TweetMedia {
  type: 'video' | 'animated_gif'
  poster: string | null
  width: number | null
  height: number | null
  durationMs: number | null
  variants: { bitrate: number; url: string; width: number | null; height: number | null }[]
}

export interface Tweet {
  id: string
  text: string
  created_at: string | null
  author: TweetAuthor
  media: TweetMedia[]
  photos: { url: string; width: number | null; height: number | null }[]
  counts: { likes: number | null; replies: number | null }
}

export interface FxUser {
  name: string
  screen_name: string
  avatar: string
  banner: string | null
  description: string
  location: string
  website: string | null
  followers: number | null
  following: number | null
  tweets: number | null
  likes: number | null
  media_count: number | null
  joined: string | null
  verified: boolean
  verification_type: string | null
  protected: boolean
}

/** 从推文链接或纯 ID 里提取推文 ID */
export function parseTweetId(input: string): string | null {
  const s = input.trim()
  if (/^\d{5,25}$/.test(s)) return s
  const m = s.match(/(?:x\.com|twitter\.com)\/[^/]+\/status(?:es)?\/(\d+)/i)
  return m ? m[1] : null
}

export function parseUsername(input: string): string | null {
  const s = input.trim().replace(/^@/, '')
  const m = s.match(/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})/i)
  const name = m ? m[1] : s
  return /^[A-Za-z0-9_]{1,15}$/.test(name) ? name : null
}

export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path)
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? `请求失败（${res.status}）`)
  return data as T
}

export function fmtNum(n: number | null | undefined): string {
  if (n == null) return '—'
  if (n >= 10000) return `${(n / 10000).toFixed(1).replace(/\.0$/, '')} 万`
  return n.toLocaleString()
}

export function fmtDate(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`
}

export function proxyImg(url: string): string {
  return `/api/img?url=${encodeURIComponent(url)}`
}

export function downloadBlob(blob: Blob, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
