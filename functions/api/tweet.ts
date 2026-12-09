// GET /api/tweet?id=<tweetId>
// 用 X 公开 syndication 接口解析推文，无需任何密钥。
// 返回规整后的 JSON：正文、作者、媒体（视频各清晰度直链 / 图片）。

interface Variant {
  bitrate: number
  url: string
  width: number | null
  height: number | null
}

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

function parseSize(url: string): { width: number | null; height: number | null } {
  const m = url.match(/\/(\d+)x(\d+)\//)
  return m ? { width: Number(m[1]), height: Number(m[2]) } : { width: null, height: null }
}

export const onRequestGet: PagesFunction = async ({ request }) => {
  const id = new URL(request.url).searchParams.get('id') ?? ''
  if (!/^\d{5,25}$/.test(id)) {
    return json({ error: '推文 ID 不正确，请粘贴完整的推文链接。' }, 400)
  }

  const api =
    `https://cdn.syndication.twimg.com/tweet-result?id=${id}` +
    `&token=${syndicationToken(id)}&lang=zh-cn`

  let res: Response
  try {
    res = await fetch(api, {
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; mlnay-x/0.1)' },
      cf: { cacheTtl: 300, cacheEverything: true },
    })
  } catch {
    return json({ error: '连接 X 接口失败，请稍后再试。' }, 502)
  }

  if (res.status === 404) {
    return json({ error: '推文不存在，或作者已删除 / 设为受保护。' }, 404)
  }
  if (!res.ok) {
    return json({ error: `X 接口返回 ${res.status}，请稍后再试。` }, 502)
  }

  const data: any = await res.json().catch(() => null)
  if (!data || data.__typename === 'TweetTombstone' || !data.user) {
    return json({ error: '这条推文不可见（可能已删除、受保护或被限制）。' }, 404)
  }

  const media = (Array.isArray(data.mediaDetails) ? data.mediaDetails : [])
    .filter((m: any) => m.type === 'video' || m.type === 'animated_gif')
    .map((m: any) => {
      const variants: Variant[] = (m.video_info?.variants ?? [])
        .filter((v: any) => v.content_type === 'video/mp4')
        .map((v: any) => ({
          bitrate: v.bitrate ?? 0,
          url: v.url,
          ...parseSize(v.url),
        }))
        .sort((a: Variant, b: Variant) => b.bitrate - a.bitrate)
      return {
        type: m.type as 'video' | 'animated_gif',
        poster: m.media_url_https ?? null,
        width: m.original_info?.width ?? null,
        height: m.original_info?.height ?? null,
        durationMs: m.video_info?.duration_millis ?? null,
        variants,
      }
    })

  const photos = (Array.isArray(data.photos) ? data.photos : []).map((p: any) => ({
    url: p.url,
    width: p.width ?? null,
    height: p.height ?? null,
  }))

  return json({
    id,
    text: data.text ?? '',
    created_at: data.created_at ?? null,
    lang: data.lang ?? null,
    author: {
      name: data.user.name ?? '',
      screen_name: data.user.screen_name ?? '',
      avatar: (data.user.profile_image_url_https ?? '').replace('_normal', '_200x200'),
      verified: Boolean(data.user.is_blue_verified ?? data.user.verified),
    },
    media,
    photos,
    counts: {
      likes: data.favorite_count ?? null,
      replies: data.conversation_count ?? null,
    },
  })
}
