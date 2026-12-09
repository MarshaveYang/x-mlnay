// GET /api/tweet?id=<tweetId>
// 多数据源兜底链解析推文，无需任何密钥：
//   1. X syndication（敏感内容会返回 TweetTombstone）
//   2. fxtwitter
//   3. vxtwitter
// 三路都规整成同一结构；全部失败才报不可见。

import {
  mapFxTwitter,
  mapSyndication,
  mapVxTwitter,
  type NormalizedTweet,
} from './_tweetmap'

const BROWSER_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

// syndication 接口的 token 算法（公开嵌入组件同款）
function syndicationToken(id: string): string {
  return ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '')
}

async function fetchJson(url: string, headers: Record<string, string>): Promise<any | null> {
  try {
    const res = await fetch(url, {
      headers,
      cf: { cacheTtl: 300, cacheEverything: true },
    })
    if (!res.ok) return null
    // fxtwitter 被挑战拦截时会返回 HTML，json 解析失败即视为不可用
    return await res.json().catch(() => null)
  } catch {
    return null
  }
}

async function viaSyndication(id: string): Promise<NormalizedTweet | null> {
  const api =
    `https://cdn.syndication.twimg.com/tweet-result?id=${id}` +
    `&token=${syndicationToken(id)}&lang=zh-cn`
  const data = await fetchJson(api, { 'user-agent': BROWSER_UA })
  return mapSyndication(id, data)
}

async function viaFxTwitter(id: string): Promise<NormalizedTweet | null> {
  const data = await fetchJson(`https://api.fxtwitter.com/status/${id}`, {
    'user-agent': BROWSER_UA,
    accept: 'application/json',
  })
  return mapFxTwitter(id, data)
}

async function viaVxTwitter(id: string): Promise<NormalizedTweet | null> {
  const data = await fetchJson(`https://api.vxtwitter.com/Twitter/status/${id}`, {
    'user-agent': BROWSER_UA,
    accept: 'application/json',
  })
  return mapVxTwitter(id, data)
}

export const onRequestGet: PagesFunction = async ({ request }) => {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!/^\d{5,25}$/.test(id)) {
    return json({ error: '推文 ID 不正确，请粘贴完整的推文链接。' }, 400)
  }

  const tweet =
    (await viaSyndication(id)) ?? (await viaFxTwitter(id)) ?? (await viaVxTwitter(id))

  if (!tweet) {
    return json(
      { error: '这条推文不可见（可能已删除、受保护或被限制），三个数据源都没读到。' },
      404,
    )
  }
  return json(tweet)
}
