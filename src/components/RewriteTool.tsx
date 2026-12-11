import { useState } from 'react'
import { apiGet, parseTweetId, type Tweet } from '../lib'
import { ErrorNote, ToolCard } from './ui'

const STYLES = [
  { key: 'viral', label: '爆文体', desc: '钩子开头，观点鲜明' },
  { key: 'concise', label: '简洁', desc: '只留核心信息' },
  { key: 'humor', label: '幽默', desc: '轻松诙谐不油腻' },
  { key: 'pro', label: '专业', desc: '冷静的行业分析' },
] as const

type StyleKey = (typeof STYLES)[number]['key']

const STYLE_PROMPT: Record<StyleKey, string> = {
  viral: 'X 爆文体：开头有钩子，短句分段，观点鲜明，结尾留互动问题或金句',
  concise: '简洁体：删繁就简，只留核心信息',
  humor: '幽默体：轻松诙谐，可以用比喻和自嘲，但不油腻',
  pro: '专业体：条理清晰，术语准确，像行业观察者的冷静分析',
}

export default function RewriteTool() {
  const [text, setText] = useState('')
  const [style, setStyle] = useState<StyleKey>('viral')
  const [length, setLength] = useState(280)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState('')
  const [remaining, setRemaining] = useState<number | null>(null)
  const [copied, setCopied] = useState('')

  async function maybeLoadLink(): Promise<string> {
    const id = parseTweetId(text)
    if (!id) return text.trim()
    const tweet = await apiGet<Tweet>(`/api/tweet?id=${id}`)
    setText(tweet.text)
    return tweet.text
  }

  async function run() {
    if (!text.trim()) return setErr('请先粘贴正文，或贴一条推文链接自动读原文。')
    setBusy(true)
    setErr('')
    setResult('')
    try {
      const source = await maybeLoadLink()
      const res = await fetch('/api/rewrite', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: source, style, length }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        if (typeof data?.remaining === 'number') setRemaining(data.remaining)
        throw new Error(data?.error ?? `改写失败（${res.status}）`)
      }
      setResult(data.result)
      if (typeof data.remaining === 'number') setRemaining(data.remaining)
    } catch (e) {
      setErr(e instanceof Error ? e.message : '改写失败')
    } finally {
      setBusy(false)
    }
  }

  function buildPrompt(source: string): string {
    return (
      `请把下面这段内容改写成适合发在 X（推特）上的帖子。\n` +
      `要求：保留核心观点和关键事实，换一种表达重新组织，不要照抄原句，不要编造数据，只输出正文。\n` +
      `风格：${STYLE_PROMPT[style]}\n目标字数：约 ${length} 字。\n\n原文：\n${source}`
    )
  }

  async function copyPrompt() {
    if (!text.trim()) return setErr('请先粘贴正文，或贴一条推文链接自动读原文。')
    setErr('')
    try {
      const source = await maybeLoadLink()
      await navigator.clipboard.writeText(buildPrompt(source))
      setCopied('提示词已复制，去你的 AI 里粘贴即可。')
    } catch {
      setErr('复制失败，请检查浏览器剪贴板权限。')
    }
  }

  async function copyResult() {
    await navigator.clipboard.writeText(result).catch(() => {})
    setCopied('改写结果已复制。')
  }

  return (
    <ToolCard
      id="rewrite"
      no="TOOL 04"
      title="AI 改写"
      desc="保留观点，换成你的表达。站内免费改写每人每天 2 次（无需登录、无需 API Key）；次数用完或想用更强的模型，一键复制提示词去你自己的 AI。"
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        maxLength={4000}
        placeholder="粘贴要改写的正文，或者贴一条推文链接（自动读取原文）…"
        className="w-full rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3.5 py-3 outline-none placeholder:text-[var(--muted)]/70 focus:border-[var(--green)] focus:ring-2 focus:ring-[#36534333]"
      />
      <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4">
        <div>
          <p className="mb-2 text-sm font-semibold">风格</p>
          <div className="flex flex-wrap gap-2">
            {STYLES.map((s) => (
              <button
                key={s.key}
                title={s.desc}
                onClick={() => setStyle(s.key)}
                className={`rounded-lg border px-3.5 py-1.5 text-sm font-medium transition ${
                  style === s.key
                    ? 'border-[var(--accent)] font-semibold text-[var(--accent)] underline underline-offset-4'
                    : 'border-[var(--line)] bg-[var(--sheet)] hover:border-[var(--green)]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="mb-2 block text-sm font-semibold">目标字数约 {length} 字</span>
          <input
            type="range"
            min={80}
            max={800}
            step={20}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className="w-44 accent-[#365343]"
          />
        </label>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          onClick={run}
          disabled={busy}
          className="min-h-11 rounded-full bg-[var(--btn-light-bg)] px-5 font-semibold text-[var(--ink)] transition hover:text-[var(--accent)] disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? '改写中…' : '免费改写'}
        </button>
        <span className="text-sm text-[var(--muted)]">
          每人每天免费 2 次{remaining != null ? `，今日还剩 ${remaining} 次` : ''}
        </span>
      </div>

      {err && <ErrorNote msg={err} />}

      {result && (
        <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--sheet)] p-4">
          <p className="whitespace-pre-wrap leading-relaxed">{result}</p>
          <div className="mt-3 flex items-center gap-3">
            <button
              onClick={copyResult}
              className="rounded-lg border border-[var(--green)] px-3.5 py-1.5 text-sm font-semibold text-[var(--deep)] transition hover:text-[var(--accent)]"
            >
              复制结果
            </button>
            <span className="text-xs text-[var(--muted)]">
              {result.length} 字 · AI 草稿，发布前请自己读一遍、加上你的看法
            </span>
          </div>
        </div>
      )}

      <div className="mt-6 rounded-xl border border-dashed border-[var(--line)] bg-[var(--sheet)] p-4">
        <p className="font-semibold text-[var(--deep)]">用自己的 AI 改写（不限次数）</p>
        <p className="mt-1 text-sm text-[var(--muted)]">
          已经订阅了 ChatGPT / Claude / DeepSeek？复制我们调好的提示词，粘贴过去就是同样的改写效果，模型还更强。
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            onClick={copyPrompt}
            className="rounded-lg border border-[var(--green)] px-3.5 py-1.5 text-sm font-semibold text-[var(--deep)] transition hover:text-[var(--accent)]"
          >
            复制提示词
          </button>
          {[
            ['ChatGPT', 'https://chatgpt.com'],
            ['Claude', 'https://claude.ai'],
            ['DeepSeek', 'https://chat.deepseek.com'],
          ].map(([label, href]) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3.5 py-1.5 text-sm font-medium transition hover:border-[var(--green)]"
            >
              打开 {label} ↗
            </a>
          ))}
        </div>
        {copied && <p className="mt-2 text-sm text-[var(--green)]">{copied}</p>}
      </div>
    </ToolCard>
  )
}
