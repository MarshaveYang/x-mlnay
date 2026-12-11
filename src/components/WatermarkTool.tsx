import { useEffect, useRef, useState } from 'react'
import { downloadBlob } from '../lib'
import { ToolCard } from './ui'

type Pos = 'br' | 'bl' | 'tr' | 'tl' | 'center'
const POSITIONS: { key: Pos; label: string }[] = [
  { key: 'br', label: '右下' },
  { key: 'bl', label: '左下' },
  { key: 'tr', label: '右上' },
  { key: 'tl', label: '左上' },
  { key: 'center', label: '居中' },
]

export default function WatermarkTool() {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [name, setName] = useState('')
  const [pos, setPos] = useState<Pos>('br')
  const [opacity, setOpacity] = useState(0.85)
  const [tile, setTile] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  function onFile(file: File | undefined) {
    if (!file) return
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => setImg(image)
    image.src = url
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !img) return
    const ctx = canvas.getContext('2d')!
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    ctx.drawImage(img, 0, 0)

    const text = name.trim() || '@mlnay'
    const size = Math.max(20, Math.round(canvas.width / 28))
    ctx.font = `600 ${size}px "Noto Sans SC","PingFang SC",sans-serif`
    const tw = ctx.measureText(text).width
    const padX = size * 0.7
    const padY = size * 0.45
    const bw = tw + padX * 2
    const bh = size + padY * 2
    const margin = size * 0.8

    const drawBadge = (x: number, y: number) => {
      ctx.save()
      ctx.globalAlpha = opacity
      ctx.fillStyle = 'rgba(15,20,25,0.55)'
      ctx.beginPath()
      ctx.roundRect(x, y, bw, bh, bh / 2)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, x + padX, y + bh / 2 + 1)
      ctx.restore()
    }

    if (tile) {
      const stepX = bw + size * 4
      const stepY = bh + size * 4
      for (let y = margin; y + bh < canvas.height; y += stepY) {
        for (let x = margin; x + bw < canvas.width; x += stepX) drawBadge(x, y)
      }
    } else {
      const x =
        pos === 'br' || pos === 'tr'
          ? canvas.width - bw - margin
          : pos === 'center'
            ? (canvas.width - bw) / 2
            : margin
      const y =
        pos === 'br' || pos === 'bl'
          ? canvas.height - bh - margin
          : pos === 'center'
            ? (canvas.height - bh) / 2
            : margin
      drawBadge(x, y)
    }
  }, [img, name, pos, opacity, tile])

  function save() {
    canvasRef.current?.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'mlnay-watermark.png')
    }, 'image/png')
  }

  return (
    <ToolCard
      id="watermark"
      no="TOOL 03"
      title="图片水印"
      desc="给配图加上你的账号水印，防搬运。图片只在你的浏览器里处理，不上传服务器。"
    >
      <div className="grid gap-5 md:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--line)] bg-[var(--sheet)] px-4 py-6 text-center transition hover:border-[var(--green)]">
            <span className="font-semibold text-[var(--deep)]">点击选择图片</span>
            <span className="text-sm text-[var(--muted)]">PNG / JPG 均可，原图不离开你的设备</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">水印文字</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="@你的账号"
              className="min-h-11 w-full rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3.5 outline-none focus:border-[var(--green)]"
            />
          </label>
          <div>
            <p className="mb-2 text-sm font-semibold">位置</p>
            <div className="flex flex-wrap gap-2">
              {POSITIONS.map((p) => (
                <button
                  key={p.key}
                  disabled={tile}
                  onClick={() => setPos(p.key)}
                  className={`rounded-lg border px-3.5 py-1.5 text-sm font-medium transition disabled:opacity-40 ${
                    pos === p.key && !tile
                      ? 'border-[var(--accent)] font-semibold text-[var(--accent)] underline underline-offset-4'
                      : 'border-[var(--line)] bg-[var(--sheet)] hover:border-[var(--green)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              <button
                onClick={() => setTile(!tile)}
                className={`rounded-lg border px-3.5 py-1.5 text-sm font-medium transition ${
                  tile
                    ? 'border-[var(--accent)] font-semibold text-[var(--accent)] underline underline-offset-4'
                    : 'border-[var(--line)] bg-[var(--sheet)] hover:border-[var(--green)]'
                }`}
              >
                平铺满图
              </button>
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">
              不透明度 {Math.round(opacity * 100)}%
            </span>
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-full accent-[#365343]"
            />
          </label>
          <button
            onClick={save}
            disabled={!img}
            className="min-h-11 rounded-full bg-[var(--btn-light-bg)] px-5 font-semibold text-[var(--ink)] transition hover:text-[var(--accent)] disabled:opacity-40"
          >
            下载带水印图片
          </button>
        </div>
        <div className="flex min-h-48 items-start justify-center rounded-xl border border-[var(--line)] bg-[var(--sheet)] p-3">
          {img ? (
            <canvas ref={canvasRef} className="max-h-[480px] w-auto max-w-full rounded-lg" />
          ) : (
            <>
              <canvas ref={canvasRef} className="hidden" />
              <p className="self-center text-sm text-[var(--muted)]">预览会出现在这里</p>
            </>
          )}
        </div>
      </div>
    </ToolCard>
  )
}
