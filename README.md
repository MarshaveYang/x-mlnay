# x-mlnay · X 工具箱

x.mlnay.com — mlnay 出海工具站的 X 工具分站。免费、无需登录、无需 API Key。

## 功能

| 工具 | 说明 | 实现 |
| --- | --- | --- |
| X 视频 / 动图下载 | 贴推文链接，列各清晰度 mp4 直链 | Pages Function 调 X syndication 公开接口 |
| 蓝V海报 | 推文生成分享图，多配色，可加标题/水印 | 浏览器 canvas；头像/配图走本站图片代理防跨域 |
| 图片水印 | 上传图片加账号水印，位置/透明度/平铺 | 纯浏览器 canvas，不上传 |
| AI 改写 | 爆文体/简洁/幽默/专业，目标字数可调；贴链接自动读原文 | Workers AI（GLM-4.7-Flash）+ KV 限流 |
| 账号速览 | 粉丝/关注/推文量/注册时间/认证 | X syndication 时间线（fxtwitter 兜底） |
| 限流检查 | 启发式可见性检查，仅供参考 | syndication 时间线可见性 |

AI 改写另有「复制提示词去自己的 AI」：生成调好的提示词一键复制，
跳转 ChatGPT / Claude / DeepSeek，用自己的订阅不限次数。
本站不提供自带 API Key 功能。

## 限流规则（AI 改写）

- **每 IP 每天 2 次**，KV 按 `IP + 日期` 计数，超限返回 429 和中文提示。
- **全站每天总上限 200 次**，额度将尽自动停，绝不产生 Workers AI 超额账单。
- 正文上限 2000 字。
- KV 未绑定时降级为不限流但不崩溃（仅供本地调试，线上务必绑定）。

## 技术栈

Vite + React + TypeScript + Tailwind CSS v4，部署 Cloudflare Pages + Pages Functions。

```
src/            前端（六个工具组件）
functions/api/  tweet / user / shadowban / img / rewrite
public/         logo-mark.png（与 mlnay 三站同款）
wrangler.toml   Pages + AI + KV 绑定声明
```

## 本地开发

```bash
npm install
npm run dev          # 只看前端（/api 不可用）
npm run build        # 产物 dist/
npx wrangler pages dev dist --kv RATE_KV   # 前端 + Functions 一起跑
```

注意：本地 `wrangler pages dev` 的 Workers AI 绑定走远程，需要先 `wrangler login`；
不绑 AI 时 `/api/rewrite` 返回 503 中文提示，其余接口正常。

## 部署（Cloudflare Pages）

1. Pages → Create → Connect to Git，选本仓库（生产分支 `main`）。
2. 构建设置：Framework preset 选 None 或 Vite；**Build command `npm run build`**，
   **Build output directory `dist`**。
3. 绑定（Settings → Bindings，Production 与 Preview 都加）：
   - **Workers AI**：binding 名 `AI`
   - **KV namespace**：binding 名 `RATE_KV`
     （先在 Workers & Pages → KV 创建一个命名空间，如 `mlnay-x-rate`，再绑定；
     若用 wrangler.toml 管理，把命名空间 id 填进 `wrangler.toml` 的占位符）
4. 自定义域名：Pages 项目 → Custom domains → 添加 `x.mlnay.com`
   （mlnay.com 在同一 Cloudflare 账号时 DNS 记录自动创建）。
5. 部署后冒烟：打开 x.mlnay.com，依次试视频下载（贴一条带视频的推文）、
   账号速览、AI 改写各一次；改写连试 3 次，第 3 次应提示今日次数用完。

## 说明

- 推文解析走 X 公开 syndication 接口，用户数据走 X syndication 时间线（fxtwitter 兜底），
  均为免密钥的公开数据；上游接口若变更，相应工具会返回中文错误提示。
- 图片代理 `/api/img` 只允许 `pbs.twimg.com` / `video.twimg.com` / `abs.twimg.com`。
- 本站与 X Corp. 无关。下载/海报请只用于你有权使用的内容，二次传播保留署名。
