import PosterTool from './components/PosterTool'
import RewriteTool from './components/RewriteTool'
import ShadowbanTool from './components/ShadowbanTool'
import UserTool from './components/UserTool'
import VideoTool from './components/VideoTool'
import WatermarkTool from './components/WatermarkTool'

const NAV = [
  ['主站', 'https://mlnay.com'],
  ['手记', 'https://blog.mlnay.com'],
  ['VPS 精选', 'https://vps.mlnay.com'],
] as const

const TOOLS = [
  ['#video', '视频下载'],
  ['#poster', '蓝V海报'],
  ['#watermark', '图片水印'],
  ['#rewrite', 'AI 改写'],
  ['#user', '账号速览'],
  ['#shadowban', '限流检查'],
] as const

export default function App() {
  return (
    <div className="mx-auto w-[calc(100%-32px)] max-w-[880px]">
      <header className="sticky top-0 z-10 -mx-4 border-b border-[var(--line)] bg-[#f8f4eaf2] px-4 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
          <a href="/" className="flex items-center gap-2.5 no-underline">
            <img src="/logo-mark.png" alt="mlnay" className="h-[30px] w-[30px] rounded-[7px]" />
            <b className="text-[19px] tracking-tight text-[var(--deep)]">mlnay</b>
            <span className="text-sm text-[var(--muted)]">· 慕岚奈</span>
            <span className="rounded-full bg-[var(--deep)] px-2.5 py-0.5 text-xs font-bold text-[var(--paper)]">
              X 工具
            </span>
          </a>
          <nav className="flex items-center gap-4 text-[13px] font-semibold">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="py-1 no-underline hover:text-[var(--green)] hover:underline hover:underline-offset-4">
                {label}
              </a>
            ))}
            <span className="hidden items-center gap-1.5 rounded-full border border-[#2f5d4359] px-2.5 py-0.5 text-xs font-semibold text-[var(--deep)] sm:inline-flex">
              <i className="h-1.5 w-1.5 rounded-full bg-[var(--green)]" />
              免费 · 无需登录
            </span>
          </nav>
        </div>
      </header>

      <main className="pb-16">
        <div className="py-10 sm:py-14">
          <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--green)]">
            MLNAY WORKSHOP · X TOOLBOX
          </p>
          <h1 className="mt-3 text-4xl font-bold leading-tight tracking-tight text-[var(--deep)] sm:text-5xl">
            X 工具箱，
            <br />
            <span className="text-[var(--green)]">打开就能用。</span>
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
            视频下载、蓝V海报、图片水印、AI 改写、账号速览、限流检查——六件小工具，
            不登录、不绑卡、不填 API Key。AI 改写每人每天免费 2 次，额度写在明处，用完自动停。
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {TOOLS.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="rounded-full border border-[var(--line)] bg-[var(--sheet)] px-3.5 py-1.5 text-sm font-semibold no-underline transition hover:border-[var(--green)] hover:text-[var(--green)]"
              >
                {label}
              </a>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <VideoTool />
          <PosterTool />
          <WatermarkTool />
          <RewriteTool />
          <UserTool />
          <ShadowbanTool />
        </div>

        <div className="mt-10 rounded-2xl border border-[var(--line)] bg-[var(--sheet)] p-5 text-sm leading-relaxed text-[var(--muted)] sm:p-7">
          <p className="mb-2 font-bold text-[var(--deep)]">使用须知</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>下载、海报、水印请只用于你有权使用的内容；二次传播请保留原作者署名。</li>
            <li>AI 改写生成的是草稿，发布前请自己读一遍、加上你的观点，别整段搬运。</li>
            <li>限流检查是启发式推断，仅供参考，不代表 X 官方判定。</li>
            <li>本站不收集账号、不存你的输入；AI 改写按 IP 计数限流，计数次日清零。</li>
          </ul>
        </div>
      </main>

      <footer className="border-t border-[var(--line)] py-8 text-sm text-[var(--muted)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2">
            <img src="/logo-mark.png" alt="" className="h-6 w-6 rounded-md" />
            <span>
              <b className="text-[var(--deep)]">mlnay · 慕岚奈</b> — 肉身尚未启程，数字工地已经开工。
            </span>
          </p>
          <p>
            联系：
            <a href="mailto:yang@mlnay.com" className="font-semibold text-[var(--green)] no-underline hover:underline">
              yang@mlnay.com
            </a>
          </p>
        </div>
        <p className="mt-3 text-xs">
          免费 · 无需登录 · 开源工具免费，规则从零自建。本站与 X Corp. 无关。
        </p>
      </footer>
    </div>
  )
}
