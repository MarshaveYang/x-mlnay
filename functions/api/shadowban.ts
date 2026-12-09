// GET /api/shadowban?u=<username>
// 启发式限流检查（简化版）：没有 X 官方 API，只能从公开可见性推断。
// 数据源：X syndication 时间线（fxtwitter 兜底，见 _xprofile.ts）。
// 五项检查：账号存在、非受保护、最近推文可读、关注/粉丝结构、资料完整度。
// 结论仅供参考，不代表 X 官方判定。

import { fetchProfile } from './_xprofile'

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

  const profile = await fetchProfile(u)
  const checks: Check[] = []

  if (!profile) {
    checks.push({
      label: '账号可见性',
      status: 'bad',
      detail: '公开接口查不到这个账号：可能不存在、已注销、被冻结、受保护，或接口暂时不可用。',
    })
    return json({
      username: u,
      verdict: '无法确认',
      level: 'bad',
      checks,
      disclaimer: '启发式检查，仅供参考，不代表 X 官方判定。',
    })
  }

  const user = profile.user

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

  // syndication 时间线里能读到最近推文，说明推文公开可见；
  // 兜底数据源拿不到时间线时标 unknown，不误报。
  let tweetCheck: Check
  if (profile.tweetIds.length > 0) {
    tweetCheck = {
      label: '推文公开可读性',
      status: 'ok',
      detail: `最近 ${profile.tweetIds.length} 条推文能通过 X 公开嵌入时间线读到，没有被整体屏蔽。`,
    }
  } else if (profile.source === 'syndication') {
    tweetCheck = {
      label: '推文公开可读性',
      status: user.protected ? 'warn' : 'unknown',
      detail: user.protected
        ? '受保护账号的时间线对非粉丝不可读，属正常现象。'
        : '公开时间线里没读到最近推文（可能长期未发推，或可见性受限），无法确证。',
    }
  } else {
    tweetCheck = {
      label: '推文公开可读性',
      status: 'unknown',
      detail: '主数据源暂时不可用，没能取到最近推文样本，无法验证。',
    }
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
