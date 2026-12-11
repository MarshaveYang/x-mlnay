import { useEffect, useRef, useState } from 'react'
import { apiGet, downloadBlob, fmtDate, parseTweetId, proxyImg, type Tweet } from '../lib'
import { ErrorNote, InputRow, ToolCard } from './ui'

type ThemeKey = 'white' | 'black' | 'paper'
const THEMES: Record<ThemeKey, { label: string; bg: string; ink: string; sub: string; line: string }> = {
  white: { label: '极简白', bg: '#ffffff', ink: '#0f1419', sub: '#536471', line: '#e6e9ec' },
  black: { label: '深夜黑', bg: '#15202b', ink: '#f7f9f9', sub: '#8b98a5', line: '#2f3b47' },
  paper: { label: '纸张米黄', bg: '#f8f4ea', ink: '#1d2620', sub: '#6b7263', line: '#e0d7bf' },
}

const W = 1080
const PAD = 72

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    if (!para) {
      lines.push('')
      continue
    }
    let line = ''
    for (const ch of para) {
      if (ctx.measureText(line + ch).width > maxWidth && line) {
        lines.push(line)
        line = ch
      } else {
        line += ch
      }
    }
    lines.push(line)
  }
  return lines
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

export default function PosterTool() {
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [tweet, setTweet] = useState<Tweet | null>(null)
  const [theme, setTheme] = useState<ThemeKey>('paper')
  const [title, setTitle] = useState('')
  const [watermark, setWatermark] = useState('')
  const canvasRef = useRef<HTMLCanvasElement>(null)

  async function run() {
    const id = parseTweetId(input)
    if (!id) return setErr('没认出推文链接，请粘贴 x.com/.../status/... 格式的完整链接。')
    setBusy(true)
    setErr('')
    try {
      setTweet(await apiGet<Tweet>(`/api/tweet?id=${id}`))
    } catch (e) {
      setErr(e instanceof Error ? e.message : '读取失败')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (!tweet || !canvasRef.current) return
    let cancelled = false
    ;(async () => {
      const t = THEMES[theme]
      const canvas = canvasRef.current!
      const ctx = canvas.getContext('2d')!
      const font = (size: number, weight = 400) =>
        `${weight} ${size}px "Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif`

      // 先量高度
      ctx.font = font(40)
      const bodyLines = wrapText(ctx, tweet.text || '（无正文）', W - PAD * 2)
      ctx.font = font(46, 700)
      const titleLines = title.trim() ? wrapText(ctx, title.trim(), W - PAD * 2) : []
      const photo = tweet.photos[0]
      const photoH = photo?.width && photo?.height
        ? Math.min(720, ((W - PAD * 2) * photo.height) / photo.width)
        : 0
      const H =
        PAD + (titleLines.length ? titleLines.length * 62 + 36 : 0) + 96 + 40 +
        bodyLines.length * 60 + (photoH ? photoH + 36 : 0) + 44 + 56 + PAD
      canvas.width = W
      canvas.height = H

      ctx.fillStyle = t.bg
      ctx.fillRect(0, 0, W, H)
      let y = PAD

      if (titleLines.length) {
        ctx.fillStyle = t.ink
        ctx.font = font(46, 700)
        for (const line of titleLines) {
          y += 56
          ctx.fillText(line, PAD, y)
          y += 6
        }
        y += 30
      }

      // 作者行
      const avatar = tweet.author.avatar ? await loadImage(proxyImg(tweet.author.avatar)) : null
      if (cancelled) return
      if (avatar) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(PAD + 48, y + 48, 48, 0, Math.PI * 2)
        ctx.clip()
        ctx.drawImage(avatar, PAD, y, 96, 96)
        ctx.restore()
      }
      ctx.fillStyle = t.ink
      ctx.font = font(38, 700)
      ctx.fillText(tweet.author.name, PAD + 120, y + 42)
      if (tweet.author.verified) {
        const wName = ctx.measureText(tweet.author.name).width
        ctx.fillStyle = '#1d9bf0'
        ctx.beginPath()
        ctx.arc(PAD + 120 + wName + 26, y + 30, 17, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.moveTo(PAD + 120 + wName + 18, y + 30)
        ctx.lineTo(PAD + 120 + wName + 24, y + 37)
        ctx.lineTo(PAD + 120 + wName + 35, y + 22)
        ctx.stroke()
      }
      ctx.fillStyle = t.sub
      ctx.font = font(32)
      ctx.fillText(`@${tweet.author.screen_name}`, PAD + 120, y + 86)
      y += 96 + 40

      // 正文
      ctx.fillStyle = t.ink
      ctx.font = font(40)
      for (const line of bodyLines) {
        y += 48
        ctx.fillText(line, PAD, y)
        y += 12
      }

      // 配图
      if (photo && photoH) {
        const img = await loadImage(proxyImg(photo.url))
        if (cancelled) return
        if (img) {
          y += 24
          ctx.save()
          ctx.beginPath()
          ctx.roundRect(PAD, y, W - PAD * 2, photoH, 20)
          ctx.clip()
          ctx.drawImage(img, PAD, y, W - PAD * 2, photoH)
          ctx.restore()
          y += photoH + 12
        }
      }

      // 页脚
      y += 44
      ctx.strokeStyle = t.line
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(PAD, y)
      ctx.lineTo(W - PAD, y)
      ctx.stroke()
      y += 52
      ctx.fillStyle = t.sub
      ctx.font = font(30)
      ctx.fillText(fmtDate(tweet.created_at), PAD, y)
      const right = watermark.trim() || 'x.mlnay.com'
      ctx.fillText(right, W - PAD - ctx.measureText(right).width, y)
    })()
    return () => {
      cancelled = true
    }
  }, [tweet, theme, title, watermark])

  function save() {
    canvasRef.current?.toBlob((blob) => {
      if (blob) downloadBlob(blob, `mlnay-poster-${tweet?.id ?? 'x'}.png`)
    }, 'image/png')
  }

  return (
    <ToolCard
      id="poster"
      no="TOOL 02"
      title="蓝V海报"
      desc="把一条推文做成好看的分享图：带原作者头像、名字和认证标，正文原样排版。图片在你的浏览器里生成。"
    >
      <InputRow
        value={input}
        onChange={setInput}
        placeholder="https://x.com/用户名/status/1234567890"
        button="读取推文"
        onSubmit={run}
        busy={busy}
      />
      {err && <ErrorNote msg={err} />}
      {tweet && (
        <div className="mt-5 grid gap-5 md:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-sm font-semibold">配色</p>
              <div className="flex gap-2">
                {(Object.keys(THEMES) as ThemeKey[]).map((k) => (
                  <button
                    key={k}
                    onClick={() => setTheme(k)}
                    className={`rounded-lg border px-3.5 py-1.5 text-sm font-medium transition ${
                      theme === k
                        ? 'border-[var(--accent)] font-semibold text-[var(--accent)] underline underline-offset-4'
                        : 'border-[var(--line)] bg-[var(--sheet)] hover:border-[var(--green)]'
                    }`}
                  >
                    {THEMES[k].label}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">标题（可选）</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="给海报加一句标题"
                className="min-h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3.5 outline-none focus:border-[var(--green)]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">水印（可选，默认 x.mlnay.com）</span>
              <input
                value={watermark}
                onChange={(e) => setWatermark(e.target.value)}
                placeholder="@你的账号"
                className="min-h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3.5 outline-none focus:border-[var(--green)]"
              />
            </label>
            <button
              onClick={save}
              className="min-h-11 rounded-full bg-[var(--btn-light-bg)] px-5 font-semibold text-[var(--ink)] transition hover:text-[var(--accent)]"
            >
              下载 PNG 海报
            </button>
          </div>
          <canvas
            ref={canvasRef}
            className="w-full self-start rounded-xl border border-[var(--line)]"
          />
        </div>
      )}
    </ToolCard>
  )
}
