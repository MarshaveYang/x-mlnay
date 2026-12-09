// X 公开资料获取（user.ts / shadowban.ts 共用）。
// 主数据源：X syndication 时间线（platform.twitter.com 嵌入页），
// 解析 HTML 里的 __NEXT_DATA__ JSON。fxtwitter 已被 Cloudflare 挑战
// 拦截，仅保留作兜底。

export interface NormalizedUser {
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

export interface ProfileResult {
  user: NormalizedUser
  tweetIds: string[]
  source: 'syndication' | 'fxtwitter'
}

const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : ''
}

/** 递归搜索第一个 screen_name 匹配且带 followers_count 的对象 */
export function findUserObject(node: unknown, username: string, depth = 0): any | null {
  if (!node || typeof node !== 'object' || depth > 30) return null
  if (Array.isArray(node)) {
    for (const item of node) {
      const hit = findUserObject(item, username, depth + 1)
      if (hit) return hit
    }
    return null
  }
  const obj = node as Record<string, any>
  if (
    typeof obj.screen_name === 'string' &&
    obj.screen_name.toLowerCase() === username.toLowerCase() &&
    typeof obj.followers_count === 'number'
  ) {
    return obj
  }
  for (const value of Object.values(obj)) {
    const hit = findUserObject(value, username, depth + 1)
    if (hit) return hit
  }
  return null
}

/** 从 timeline entries 里收集推文 id（防御性：多种可能结构都认） */
export function collectTweetIds(data: any): string[] {
  const ids: string[] = []
  const seen = new Set<string>()
  const push = (v: unknown) => {
    const id = typeof v === 'string' || typeof v === 'number' ? String(v) : ''
    if (/^\d{5,}$/.test(id) && !seen.has(id)) {
      seen.add(id)
      ids.push(id)
    }
  }
  const entries: any[] =
    data?.props?.pageProps?.timeline?.entries ??
    data?.props?.pageProps?.timeline ??
    []
  if (Array.isArray(entries)) {
    for (const entry of entries) {
      const tweet = entry?.content?.tweet ?? entry?.tweet ?? entry?.content
      push(tweet?.id_str ?? tweet?.id)
    }
  }
  return ids
}

/** 从 syndication 时间线 HTML 里抽 __NEXT_DATA__ 并解析 */
export function parseTimelineHtml(html: string, username: string): { user: any; tweetIds: string[] } | null {
  const m = html.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
  if (!m) return null
  let data: any
  try {
    data = JSON.parse(m[1])
  } catch {
    return null
  }
  const user = findUserObject(data, username)
  if (!user) return null
  return { user, tweetIds: collectTweetIds(data) }
}

export function normalizeSyndicationUser(u: any): NormalizedUser {
  const website =
    u.entities?.url?.urls?.[0]?.expanded_url ?? u.entities?.url?.urls?.[0]?.url ?? u.url ?? null
  const joinedRaw = str(u.created_at)
  const joinedDate = joinedRaw ? new Date(joinedRaw) : null
  return {
    name: str(u.name),
    screen_name: str(u.screen_name),
    avatar: str(u.profile_image_url_https).replace('_normal', '_200x200'),
    banner: str(u.profile_banner_url) || null,
    description: str(u.description),
    location: str(u.location),
    website: website ? String(website) : null,
    followers: num(u.followers_count),
    following: num(u.friends_count),
    tweets: num(u.statuses_count),
    likes: num(u.favourites_count),
    media_count: num(u.media_count),
    joined: joinedDate && !Number.isNaN(joinedDate.getTime()) ? joinedDate.toISOString() : joinedRaw || null,
    verified: Boolean(u.verified || u.is_blue_verified),
    verification_type: u.verified_type ?? (u.is_blue_verified ? 'blue' : null),
    protected: Boolean(u.protected),
  }
}

export function normalizeFxUser(u: any): NormalizedUser {
  return {
    name: u.name ?? '',
    screen_name: u.screen_name ?? '',
    avatar: (u.avatar_url ?? '').replace('_normal', '_200x200'),
    banner: u.banner_url ?? null,
    description: u.description ?? '',
    location: u.location ?? '',
    website: u.website?.url ?? null,
    followers: u.followers ?? null,
    following: u.following ?? null,
    tweets: u.tweets ?? null,
    likes: u.likes ?? null,
    media_count: u.media_count ?? null,
    joined: u.joined ?? null,
    verified: Boolean(u.verification?.verified),
    verification_type: u.verification?.type ?? null,
    protected: Boolean(u.protected),
  }
}

async function fetchSyndicationProfile(username: string): Promise<ProfileResult | null> {
  const res = await fetch(
    `https://syndication.twitter.com/srv/timeline-profile/screen-name/${encodeURIComponent(username)}?dnt=true`,
    {
      headers: {
        'user-agent': BROWSER_UA,
        referer: 'https://platform.twitter.com/',
        accept: 'text/html,application/xhtml+xml',
      },
      cf: { cacheTtl: 300, cacheEverything: true },
    },
  ).catch(() => null)
  if (!res || !res.ok) return null
  const html = await res.text().catch(() => '')
  if (!html) return null
  const parsed = parseTimelineHtml(html, username)
  if (!parsed) return null
  return {
    user: normalizeSyndicationUser(parsed.user),
    tweetIds: parsed.tweetIds,
    source: 'syndication',
  }
}

async function fetchFxProfile(username: string): Promise<ProfileResult | null> {
  const res = await fetch(`https://api.fxtwitter.com/${encodeURIComponent(username)}`, {
    headers: { 'user-agent': BROWSER_UA },
    cf: { cacheTtl: 300, cacheEverything: true },
  }).catch(() => null)
  if (!res || !res.ok) return null
  const data: any = await res.json().catch(() => null)
  if (!data?.user) return null
  return { user: normalizeFxUser(data.user), tweetIds: [], source: 'fxtwitter' }
}

/** 先 syndication，失败再 fxtwitter 兜底；都失败返回 null */
export async function fetchProfile(username: string): Promise<ProfileResult | null> {
  return (await fetchSyndicationProfile(username)) ?? (await fetchFxProfile(username))
}
