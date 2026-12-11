import { useState } from 'react'
import { apiGet, parseUsername, type FxUser } from '../lib'
import { ErrorNote, InputRow, ToolCard } from './ui'
import { UserCard } from './UserTool'

interface Check {
  label: string
  status: 'ok' | 'warn' | 'bad' | 'unknown'
  detail: string
}

interface Result {
  username: string
  user?: FxUser
  verdict: string
  level: 'ok' | 'warn' | 'bad'
  checks: Check[]
  disclaimer: string
}

const ICON = { ok: '✓', warn: '!', bad: '✕', unknown: '?' }
const COLOR = {
  ok: 'bg-[#365343] text-white',
  warn: 'bg-[#9a520a] text-white',
  bad: 'bg-[#b3261e] text-white',
  unknown: 'bg-[#8a8f84] text-white',
}

export default function ShadowbanTool() {
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState<Result | null>(null)

  async function run() {
    const name = parseUsername(input)
    if (!name) return setErr('没认出用户名，请输入 @ 后面的字符，或粘贴主页链接。')
    setBusy(true)
    setErr('')
    setResult(null)
    try {
      setResult(await apiGet<Result>(`/api/shadowban?u=${name}`))
    } catch (e) {
      setErr(e instanceof Error ? e.message : '检查失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolCard
      id="shadowban"
      no="TOOL 06"
      title="限流检查"
      desc="曝光突然掉？从公开可见性做启发式检查：账号是否可读、推文是否被屏蔽、关注结构是否异常。结果仅供参考。"
    >
      <InputRow
        value={input}
        onChange={setInput}
        placeholder="@你的用户名"
        button="开始检查"
        onSubmit={run}
        busy={busy}
      />
      {err && <ErrorNote msg={err} />}
      {result && (
        <div className="mt-5">
          <p
            className={`rounded-xl px-4 py-3 font-bold ${
              result.level === 'ok'
                ? 'bg-[#36534318] text-[var(--deep)]'
                : result.level === 'warn'
                  ? 'bg-[#9a520a18] text-[var(--warn)]'
                  : 'bg-[#b3261e14] text-[var(--red)]'
            }`}
          >
            @{result.username}：{result.verdict}
          </p>
          <ul className="mt-4 space-y-3">
            {result.checks.map((c) => (
              <li key={c.label} className="flex gap-3">
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${COLOR[c.status]}`}
                >
                  {ICON[c.status]}
                </span>
                <div>
                  <p className="font-semibold">{c.label}</p>
                  <p className="text-sm text-[var(--muted)]">{c.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">{result.disclaimer}</p>
          {result.user && <UserCard user={result.user} />}
        </div>
      )}
    </ToolCard>
  )
}
