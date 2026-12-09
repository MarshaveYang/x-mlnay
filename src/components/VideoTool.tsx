import { useState } from 'react'
import { apiGet, parseTweetId, type Tweet } from '../lib'
import { ErrorNote, InputRow, ToolCard, VerifiedBadge } from './ui'

export default function VideoTool() {
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [tweet, setTweet] = useState<Tweet | null>(null)

  async function run() {
    const id = parseTweetId(input)
    if (!id) return setErr('没认出推文链接，请粘贴 x.com/.../status/... 格式的完整链接。')
    setBusy(true)
    setErr('')
    setTweet(null)
    try {
      setTweet(await apiGet<Tweet>(`/api/tweet?id=${id}`))
    } catch (e) {
      setErr(e instanceof Error ? e.message : '解析失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolCard
      id="video"
      no="TOOL 01"
      title="X 视频 / 动图下载"
      desc="粘贴带视频或动图的推文链接，解析出各清晰度 mp4 直链，点开即可保存。文件直接从 X 服务器下载，不经过本站。"
    >
      <InputRow
        value={input}
        onChange={setInput}
        placeholder="https://x.com/用户名/status/1234567890"
        button="解析下载"
        onSubmit={run}
        busy={busy}
      />
      {err && <ErrorNote msg={err} />}
      {tweet && (
        <div className="mt-5">
          <p className="text-sm text-[var(--muted)]">
            {tweet.author.name} @{tweet.author.screen_name}
            {tweet.author.verified && <VerifiedBadge />}
          </p>
          {tweet.text && <p className="mt-1 line-clamp-3 whitespace-pre-wrap">{tweet.text}</p>}
          {tweet.media.length === 0 && (
            <ErrorNote msg="这条推文里没有视频或动图（只有文字/图片）。图片可以长按或右键直接保存原图。" />
          )}
          {tweet.media.map((m, i) => (
            <div key={i} className="mt-4 rounded-xl border border-[var(--line)] bg-white/60 p-4">
              <div className="flex flex-wrap items-start gap-4">
                {m.poster && (
                  <img
                    src={m.poster}
                    alt="视频封面"
                    className="h-24 w-40 rounded-lg object-cover"
                    loading="lazy"
                  />
                )}
                <div className="min-w-52 flex-1">
                  <p className="mb-2 font-semibold">
                    {m.type === 'animated_gif' ? '动图（GIF）' : '视频'}
                    {m.durationMs ? ` · ${(m.durationMs / 1000).toFixed(1)} 秒` : ''}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {m.variants.map((v, j) => (
                      <a
                        key={j}
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                        download
                        className="rounded-lg border border-[var(--green)] px-3 py-1.5 text-sm font-semibold text-[var(--deep)] transition hover:bg-[var(--green)] hover:text-white"
                      >
                        {v.width && v.height ? `${v.width}×${v.height}` : 'mp4'}
                        {v.bitrate
                          ? ` · ${Math.round(v.bitrate / 1000)} kbps`
                          : m.variants.length === 1
                            ? ' · 原画'
                            : ''}{' '}
                        ↓
                      </a>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-[var(--muted)]">
                    点按钮在新窗口打开视频，右键（手机长按）选择「保存视频」即可。
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </ToolCard>
  )
}
