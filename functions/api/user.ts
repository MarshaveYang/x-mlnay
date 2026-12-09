// GET /api/user?u=<username>
// 用 fxtwitter 公开接口取用户资料，规整后返回。

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export async function fetchFxUser(username: string): Promise<any | null> {
  const res = await fetch(`https://api.fxtwitter.com/${encodeURIComponent(username)}`, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; mlnay-x/0.1)' },
    cf: { cacheTtl: 300, cacheEverything: true },
  }).catch(() => null)
  if (!res || !res.ok) return null
  const data: any = await res.json().catch(() => null)
  return data?.user ?? null
}

export function normalizeUser(u: any) {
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

export const onRequestGet: PagesFunction = async ({ request }) => {
  const u = (new URL(request.url).searchParams.get('u') ?? '').replace(/^@/, '').trim()
  if (!/^[A-Za-z0-9_]{1,15}$/.test(u)) {
    return json({ error: '用户名不正确，请输入 @ 后面的那串字符。' }, 400)
  }
  const user = await fetchFxUser(u)
  if (!user) {
    return json({ error: '查不到这个账号（不存在、已注销或接口暂时不可用）。' }, 404)
  }
  return json(normalizeUser(user))
}
