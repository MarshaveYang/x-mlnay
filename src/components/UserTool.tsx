import { useState } from 'react'
import { apiGet, fmtDate, fmtNum, parseUsername, type FxUser } from '../lib'
import { ErrorNote, InputRow, ToolCard, VerifiedBadge } from './ui'

export function UserCard({ user }: { user: FxUser }) {
  const stats: [string, number | null][] = [
    ['粉丝', user.followers],
    ['关注', user.following],
    ['推文', user.tweets],
    ['获赞', user.likes],
  ]
  return (
    <div className="mt-5 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--sheet)]">
      {user.banner && <img src={user.banner} alt="" className="h-28 w-full object-cover" loading="lazy" />}
      <div className="p-5">
        <div className="flex items-center gap-3.5">
          {user.avatar && (
            <img src={user.avatar} alt="头像" className="h-16 w-16 rounded-full border border-[var(--line)]" />
          )}
          <div>
            <p className="text-lg font-bold leading-tight">
              {user.name} {user.verified && <VerifiedBadge />}
            </p>
            <p className="text-sm text-[var(--muted)]">
              @{user.screen_name}
              {user.protected ? ' · 受保护账号' : ''}
              {user.joined ? ` · ${fmtDate(user.joined)}加入` : ''}
            </p>
          </div>
        </div>
        {user.description && <p className="mt-3 whitespace-pre-wrap">{user.description}</p>}
        {(user.location || user.website) && (
          <p className="mt-2 text-sm text-[var(--muted)]">
            {user.location}
            {user.location && user.website ? ' · ' : ''}
            {user.website && (
              <a href={user.website} target="_blank" rel="noreferrer" className="text-[var(--green)] underline">
                {user.website.replace(/^https?:\/\//, '')}
              </a>
            )}
          </p>
        )}
        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          {stats.map(([label, n]) => (
            <div key={label} className="rounded-lg bg-[var(--paper)] px-2 py-3">
              <p className="text-lg font-bold text-[var(--deep)]">{fmtNum(n)}</p>
              <p className="text-xs text-[var(--muted)]">{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function UserTool() {
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [user, setUser] = useState<FxUser | null>(null)

  async function run() {
    const name = parseUsername(input)
    if (!name) return setErr('没认出用户名，请输入 @ 后面的字符，或粘贴主页链接。')
    setBusy(true)
    setErr('')
    setUser(null)
    try {
      setUser(await apiGet<FxUser>(`/api/user?u=${name}`))
    } catch (e) {
      setErr(e instanceof Error ? e.message : '查询失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <ToolCard
      id="user"
      no="TOOL 05"
      title="账号速览"
      desc="输入用户名，看公开数据：粉丝、关注、推文量、注册时间、认证状态。不用登录，不用授权。"
    >
      <InputRow
        value={input}
        onChange={setInput}
        placeholder="@用户名 或 https://x.com/用户名"
        button="查看账号"
        onSubmit={run}
        busy={busy}
      />
      {err && <ErrorNote msg={err} />}
      {user && <UserCard user={user} />}
    </ToolCard>
  )
}
