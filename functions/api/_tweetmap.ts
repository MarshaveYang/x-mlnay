// 推文多数据源规整（tweet.ts 用）。
// syndication 对敏感内容推文返回 TweetTombstone，
// 此时依次兜底 fxtwitter、vxtwitter，三路统一成同一返回结构。

export interface Variant {
  bitrate: number
  url: string
  width: number | null
  height: number | null
}

export interface NormalizedTweet {
  id: string
  text: string
  created_at: string | null
  lang: string | null
  author: { name: string; screen_name: string; avatar: string; verified: boolean }
  media: {
    type: 'video' | 'animated_gif'
    poster: string | null
    width: number | null
    height: number | null
    durationMs: number | null
    variants: Variant[]
  }[]
  photos: { url: string; width: number | null; height: number | null }[]
  counts: { likes: number | null; replies: number | null }
}

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

function str(v: unknown): string {
  return typeof v === 'string' ? v : ''
}

export function parseSize(url: string): { width: number | null; height: number | null } {
  const m = url.match(/\/(\d+)x(\d+)\//)
  return m ? { width: Number(m[1]), height: Number(m[2]) } : { width: null, height: null }
}

function avatar200(url: string): string {
  return url.replace('_normal', '_200x200')
}

// ---- syndication（cdn.syndication.twimg.com/tweet-result）----
export function mapSyndication(id: string, data: any): NormalizedTweet | null {
  if (!data || data.__typename === 'TweetTombstone' || !data.user) return null
  const media = (Array.isArray(data.mediaDetails) ? data.mediaDetails : [])
    .filter((m: any) => m.type === 'video' || m.type === 'animated_gif')
    .map((m: any) => {
      const variants: Variant[] = (m.video_info?.variants ?? [])
        .filter((v: any) => v.content_type === 'video/mp4' && v.url)
        .map((v: any) => ({ bitrate: v.bitrate ?? 0, url: v.url, ...parseSize(v.url) }))
        .sort((a: Variant, b: Variant) => b.bitrate - a.bitrate)
      return {
        type: m.type as 'video' | 'animated_gif',
        poster: m.media_url_https ?? null,
        width: num(m.original_info?.width),
        height: num(m.original_info?.height),
        durationMs: num(m.video_info?.duration_millis),
        variants,
      }
    })
  const photos = (Array.isArray(data.photos) ? data.photos : [])
    .filter((p: any) => p?.url)
    .map((p: any) => ({ url: p.url, width: num(p.width), height: num(p.height) }))
  return {
    id,
    text: str(data.text),
    created_at: data.created_at ?? null,
    lang: data.lang ?? null,
    author: {
      name: str(data.user.name),
      screen_name: str(data.user.screen_name),
      avatar: avatar200(str(data.user.profile_image_url_https)),
      verified: Boolean(data.user.is_blue_verified ?? data.user.verified),
    },
    media,
    photos,
    counts: { likes: num(data.favorite_count), replies: num(data.conversation_count) },
  }
}

// ---- fxtwitter（api.fxtwitter.com/status/{id}）----
// media.videos[] 每项可能只有单个 url（最高画质），也可能带 variants。
export function mapFxTwitter(id: string, data: any): NormalizedTweet | null {
  const t = data?.tweet
  if (!t || (data.code && data.code !== 200) || !t.author) return null
  const videos = Array.isArray(t.media?.videos) ? t.media.videos : []
  const media = videos
    .filter((v: any) => v?.url || (Array.isArray(v?.variants) && v.variants.length))
    .map((v: any) => {
      let variants: Variant[] = (Array.isArray(v.variants) ? v.variants : [])
        .filter((x: any) => x?.url && (x.content_type === 'video/mp4' || /\.mp4(\?|$)/.test(x.url)))
        .map((x: any) => ({
          bitrate: num(x.bitrate) ?? 0,
          url: x.url,
          width: num(x.width) ?? parseSize(x.url).width,
          height: num(x.height) ?? parseSize(x.url).height,
        }))
        .sort((a: Variant, b: Variant) => b.bitrate - a.bitrate)
      if (!variants.length && v.url) {
        variants = [{
          bitrate: 0,
          url: v.url,
          width: num(v.width) ?? parseSize(v.url).width,
          height: num(v.height) ?? parseSize(v.url).height,
        }]
      }
      return {
        type: (v.type === 'gif' ? 'animated_gif' : 'video') as 'video' | 'animated_gif',
        poster: v.thumbnail_url ?? null,
        width: num(v.width),
        height: num(v.height),
        durationMs: num(v.duration) != null ? Math.round(v.duration * 1000) : null,
        variants,
      }
    })
  const photos = (Array.isArray(t.media?.photos) ? t.media.photos : [])
    .filter((p: any) => p?.url)
    .map((p: any) => ({ url: p.url, width: num(p.width), height: num(p.height) }))
  return {
    id,
    text: str(t.text),
    created_at: t.created_at ?? null,
    lang: t.lang ?? null,
    author: {
      name: str(t.author.name),
      screen_name: str(t.author.screen_name),
      avatar: avatar200(str(t.author.avatar_url)),
      verified: Boolean(t.author.verified),
    },
    media,
    photos,
    counts: { likes: num(t.likes), replies: num(t.replies) },
  }
}

// ---- vxtwitter（api.vxtwitter.com/Twitter/status/{id}）----
export function mapVxTwitter(id: string, data: any): NormalizedTweet | null {
  if (!data || typeof data !== 'object' || data.error || !data.user_screen_name) return null
  const extended = Array.isArray(data.media_extended) ? data.media_extended : []
  const media = extended
    .filter((m: any) => (m.type === 'video' || m.type === 'gif') && m.url)
    .map((m: any) => ({
      type: (m.type === 'gif' ? 'animated_gif' : 'video') as 'video' | 'animated_gif',
      poster: m.thumbnail_url ?? null,
      width: num(m.size?.width) ?? parseSize(m.url).width,
      height: num(m.size?.height) ?? parseSize(m.url).height,
      durationMs: num(m.duration_millis),
      variants: [{
        bitrate: 0,
        url: m.url,
        width: num(m.size?.width) ?? parseSize(m.url).width,
        height: num(m.size?.height) ?? parseSize(m.url).height,
      }],
    }))
  const photos = extended
    .filter((m: any) => m.type === 'image' && m.url)
    .map((m: any) => ({ url: m.url, width: num(m.size?.width), height: num(m.size?.height) }))
  // date 形如 "Wed Dec 09 ..." 或 ISO；date_epoch 秒级时间戳更稳
  const created =
    num(data.date_epoch) != null
      ? new Date(data.date_epoch * 1000).toISOString()
      : (data.date ?? null)
  return {
    id,
    text: str(data.text),
    created_at: created,
    lang: data.lang ?? null,
    author: {
      name: str(data.user_name),
      screen_name: str(data.user_screen_name),
      avatar: avatar200(str(data.user_profile_image_url)),
      verified: Boolean(data.user_verified ?? data.verified),
    },
    media,
    photos,
    counts: { likes: num(data.likes), replies: num(data.replies) },
  }
}
