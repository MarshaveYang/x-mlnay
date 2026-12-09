// GET /api/shadowban?u=<username>
// 启发式限流检查（简化版）：没有 X 官方 API，只能从公开可见性推断。
// 检查项：账号是否存在、是否受保护、资料是否完整、近期活跃度、
// 以及用 syndication 接口验证其推文是否可被公开读取。
// 结论仅供参考，不代表 X 官方判定。

import { fetchFxUser, normalizeUser } from './user'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

interface Check {
  label: string
  status: 'ok' | 'warn' | 'bad' | 'unknown'
  detail: string
}

export const onRequestGet: PagesFunction = async ({ request }) => {
  const u = (new URL(request.url).searchParams.get('u') ?? '').replace(/^@/, '').trim()
  if (!/^[A-Za-z0-9_]{1,15}$/.test(u)) {
    return json({ error: '用户名不正确，请输入 @ 后面的那串字符。' }, 400)
  }

  const raw = await fetchFxUser(u)
  const checks: Check[] = []

  if (!raw) {
    checks.push({
      label: '账号可见性',
      status: 'bad',
      detail: '公开接口查不到这个账号：可能不存在、已注销、被冻结，或接口暂时不可用。',
    })
    return json({
      username: u,
      verdict: '无法确认',
      level: 'bad',
      checks,
      disclaimer: '启发式检查，仅供参考，不代表 X 官方判定。',
    })
  }

  const user = normalizeUser(raw)

  checks.push({
    label: '账号可见性',
    status: 'ok',
    detail: '账号公开资料可以正常读取，没有被整体隐藏。',
  })

  checks.push(
    user.protected
      ? {
          label: '受保护状态',
          status: 'warn',
          detail: '账号设为受保护（锁推），非粉丝看不到推文，曝光天然受限。',
        }
      : {
          label: '受保护状态',
          status: 'ok',
          detail: '账号是公开的，推文对所有人可见。',
        },
  )

  // 用 fxtwitter 拉一条最近推文，再用 syndication 验证公开可读性
  let tweetCheck: Check = {
    label: '推文公开可读性',
    status: 'unknown',
    detail: '没能取到最近推文样本，无法验证。',
  }
  try {
    const res = await fetch(
      `https://api.fxtwitter.com/2/profile/${encodeURIComponent(u)}/statuses?count=5`,
      { headers: { 'user-agent': 'Mozilla/5.0 (compatible; mlnay-x/0.1)' } },
    )
    const data: any = res.ok ? await res.json().catch(() => null) : null
    const first = data?.results?.find((t: any) => t?.id)
    if (first?.id) {
      const id = String(first.id)
      const token = ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '')
      const syn = await fetch(
        `https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=${token}&lang=zh-cn`,
        { headers: { 'user-agent': 'Mozilla/5.0 (compatible; mlnay-x/0.1)' } },
      )
      const synData: any = syn.ok ? await syn.json().catch(() => null) : null
      if (synData && synData.__typename !== 'TweetTombstone' && synData.user) {
        tweetCheck = {
          label: '推文公开可读性',
          status: 'ok',
          detail: '最近推文能通过 X 公开嵌入接口读到，没有被整体屏蔽。',
        }
      } else {
        tweetCheck = {
          label: '推文公开可读性',
          status: 'warn',
          detail: '最近推文在公开嵌入接口里读不到，可能被限制可见性，建议换一条推文再测。',
        }
      }
    }
  } catch {
    /* 保持 unknown */
  }
  checks.push(tweetCheck)

  const ratio =
    user.followers != null && user.following != null && user.following > 0
      ? user.followers / user.following
      : null
  checks.push({
    label: '关注 / 粉丝结构',
    status: ratio != null && ratio < 0.1 && (user.following ?? 0) > 1000 ? 'warn' : 'ok',
    detail:
      ratio != null
        ? `粉丝 ${user.followers?.toLocaleString()}，关注 ${user.following?.toLocaleString()}。${
            ratio < 0.1 && (user.following ?? 0) > 1000
              ? '关注远多于粉丝，容易被系统判定为批量关注行为。'
              : '结构看起来正常。'
          }`
        : '数据不足。',
  })

  checks.push({
    label: '账号资料完整度',
    status: user.description && user.avatar ? 'ok' : 'warn',
    detail:
      user.description && user.avatar
        ? '头像和简介齐全。'
        : '头像或简介缺失，新号/机器号特征会拉低权重，建议补全。',
  })

  const bad = checks.filter((c) => c.status === 'bad').length
  const warn = checks.filter((c) => c.status === 'warn').length
  const verdict =
    bad > 0 ? '疑似受限' : warn >= 2 ? '有风险信号' : warn === 1 ? '基本正常，留意一项' : '未发现明显限流信号'
  const level = bad > 0 ? 'bad' : warn > 0 ? 'warn' : 'ok'

  return json({
    username: u,
    user,
    verdict,
    level,
    checks,
    disclaimer:
      '启发式检查，仅供参考：没有 X 官方 API 时，搜索屏蔽、回复折叠等限流无法从外部确证。曝光异常时也请自查外链频率、重复内容和批量关注。',
  })
}
