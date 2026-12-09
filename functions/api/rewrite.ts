// POST /api/rewrite  { text, style, length }
// AI 改写：Cloudflare Workers AI 免费额度供能，站长买单，用户免登录免 Key。
// 限流：每 IP 每天 2 次（KV 计数，binding 名 RATE_KV）；
// 另设全站每日总上限，额度将尽自动停，绝不产生超额账单。
// KV 未绑定时降级为不限流但不崩溃（部署时请务必绑定，见 README）。

interface Env {
  AI: Ai
  RATE_KV?: KVNamespace
}

const PER_IP_DAILY = 2
const GLOBAL_DAILY = 200
const MAX_CHARS = 2000

const STYLES: Record<string, string> = {
  viral: 'X 爆文体：开头有钩子，短句分段，观点鲜明，结尾留互动问题或金句',
  concise: '简洁体：删繁就简，只留核心信息，一句话能说清不说两句',
  humor: '幽默体：轻松诙谐，可以用比喻和自嘲，但不油腻、不玩烂梗',
  pro: '专业体：条理清晰，术语准确，像行业观察者的冷静分析',
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  })
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let body: any
  try {
    body = await request.json()
  } catch {
    return json({ error: '请求格式不正确。' }, 400)
  }

  const text = String(body?.text ?? '').trim()
  const style = STYLES[body?.style] ? body.style : 'viral'
  const length = Math.min(1000, Math.max(50, Number(body?.length) || 280))

  if (!text) return json({ error: '请先粘贴要改写的正文。' }, 400)
  if (text.length > MAX_CHARS) {
    return json({ error: `正文太长了，上限 ${MAX_CHARS} 字，请节选核心段落。` }, 400)
  }
  if (!env.AI) {
    return json({ error: 'AI 服务尚未绑定，请站长在 Pages 设置里绑定 Workers AI（binding 名 AI）。' }, 503)
  }

  let ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
  // IPv6 按 /64 前缀计数，防止同一用户轮换地址绕过限流
  if (ip.includes(':')) ip = ip.split(':').slice(0, 4).join(':') + '::/64'
  const today = new Date().toISOString().slice(0, 10)
  const ipKey = `rw:${today}:${ip}`
  const globalKey = `rw:${today}:__global__`

  let used = 0
  let globalUsed = 0
  if (env.RATE_KV) {
    try {
      used = Number((await env.RATE_KV.get(ipKey)) ?? 0)
      globalUsed = Number((await env.RATE_KV.get(globalKey)) ?? 0)
    } catch {
      /* KV 读失败不阻断，继续走生成 */
    }
    if (used >= PER_IP_DAILY) {
      return json(
        {
          error: `今天的免费改写次数用完了（每人每天 ${PER_IP_DAILY} 次）。可以用下方「复制提示词」去自己的 AI 继续，明天再来。`,
          remaining: 0,
        },
        429,
      )
    }
    if (globalUsed >= GLOBAL_DAILY) {
      return json(
        { error: '今日全站免费额度已用完，明天恢复。可以用下方「复制提示词」去自己的 AI 继续。', remaining: 0 },
        429,
      )
    }
  }

  const system =
    '你是中文社交媒体文案编辑，专长把内容改写成适合发在 X（推特）上的帖子。' +
    '要求：保留原文核心观点和关键事实，换一种表达方式重新组织，不要照抄原句；' +
    '不要编造原文没有的数据；只输出改写后的正文，不要解释、不要加引号、不要写「改写如下」。'
  const user =
    `风格：${STYLES[style]}\n目标字数：约 ${length} 字（中文字符计，可上下浮动 20%）\n\n原文：\n${text}`

  let result: any
  try {
    result = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      max_tokens: 640,
      temperature: 0.7,
    })
  } catch (e) {
    const detail = e instanceof Error ? e.message.slice(0, 200) : String(e).slice(0, 200)
    return json(
      { error: 'AI 生成失败（可能今日免费额度已耗尽），请稍后再试或用复制提示词。', detail },
      502,
    )
  }

  // 兼容两种返回结构：Workers AI 原生 result.response，
  // 以及 OpenAI 兼容的 result.choices[0].message.content
  const output = String(
    result?.response ?? result?.choices?.[0]?.message?.content ?? '',
  ).trim()
  if (!output) {
    return json({ error: 'AI 没有返回内容，请重试。', detail: 'empty response' }, 502)
  }

  if (env.RATE_KV) {
    try {
      const ttl = 60 * 60 * 48
      await env.RATE_KV.put(ipKey, String(used + 1), { expirationTtl: ttl })
      await env.RATE_KV.put(globalKey, String(globalUsed + 1), { expirationTtl: ttl })
    } catch {
      /* 计数失败不影响结果返回 */
    }
  }

  return json({
    result: output,
    remaining: env.RATE_KV ? Math.max(0, PER_IP_DAILY - used - 1) : null,
  })
}
