// GET /api/user?u=<username>
// 主数据源 X syndication 时间线，fxtwitter 兜底（见 _xprofile.ts）。

import { fetchProfile } from './_xprofile'

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export const onRequestGet: PagesFunction = async ({ request }) => {
  const u = (new URL(request.url).searchParams.get('u') ?? '').replace(/^@/, '').trim()
  if (!/^[A-Za-z0-9_]{1,15}$/.test(u)) {
    return json({ error: '用户名不正确，请输入 @ 后面的那串字符。' }, 400)
  }
  const profile = await fetchProfile(u)
  if (!profile) {
    return json({ error: '查不到这个账号（不存在、已注销、受保护或接口暂时不可用）。' }, 404)
  }
  return json(profile.user)
}
