// GET /api/img?url=<encoded>
// 图片代理：只允许 X 官方图床域名，解决 canvas 跨域污染问题。

const ALLOWED_HOSTS = new Set(['pbs.twimg.com', 'video.twimg.com', 'abs.twimg.com'])

export const onRequestGet: PagesFunction = async ({ request }) => {
  const target = new URL(request.url).searchParams.get('url') ?? ''
  let url: URL
  try {
    url = new URL(target)
  } catch {
    return new Response('参数不正确', { status: 400 })
  }
  if (url.protocol !== 'https:' || !ALLOWED_HOSTS.has(url.hostname)) {
    return new Response('只允许代理 X 官方图床的图片', { status: 403 })
  }

  const res = await fetch(url.toString(), {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; mlnay-x/0.1)' },
    cf: { cacheTtl: 86400, cacheEverything: true },
  }).catch(() => null)
  if (!res || !res.ok) {
    return new Response('图片获取失败', { status: 502 })
  }

  const headers = new Headers()
  headers.set('content-type', res.headers.get('content-type') ?? 'image/jpeg')
  headers.set('cache-control', 'public, max-age=86400')
  headers.set('access-control-allow-origin', '*')
  return new Response(res.body, { status: 200, headers })
}
