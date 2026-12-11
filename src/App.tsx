import { useEffect, useState } from 'react'
import PosterTool from './components/PosterTool'
import RewriteTool from './components/RewriteTool'
import ShadowbanTool from './components/ShadowbanTool'
import UserTool from './components/UserTool'
import VideoTool from './components/VideoTool'
import WatermarkTool from './components/WatermarkTool'

const TOOLS = [
  ['#video', '视频下载'],
  ['#poster', '蓝V海报'],
  ['#watermark', '图片水印'],
  ['#rewrite', 'AI 改写'],
  ['#user', '账号速览'],
  ['#shadowban', '限流检查'],
] as const

const TABS = [
  { label: '主站', href: 'https://mlnay.com', d: 'M3 20h18M5 20L10 8l3 5 2-3 4 10' },
  { label: '博客', href: 'https://blog.mlnay.com', d: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11' },
  { label: 'VPS', href: 'https://vps.mlnay.com', d: 'M4 5h16v6H4zM4 13h16v6H4zM7 8h.01M7 16h.01' },
  { label: 'X 工具', href: '/', d: 'M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3z' },
] as const

function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
  }, [])
  const pick = (t: 'light' | 'dark') => {
    setTheme(t)
    document.documentElement.dataset.theme = t
    try { localStorage.setItem('mlnay-theme', t) } catch { /* ignore */ }
  }
  return (
    <div className="theme-toggle" role="group" aria-label="白天 / 黑夜">
      <button type="button" aria-label="白天" aria-pressed={theme === 'light'} onClick={() => pick('light')}>
        <i className={theme === 'light' ? 'on' : ''}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
        </i>
      </button>
      <button type="button" aria-label="黑夜" aria-pressed={theme === 'dark'} onClick={() => pick('dark')}>
        <i className={theme === 'dark' ? 'on' : ''}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
        </i>
      </button>
    </div>
  )
}

export default function App() {
  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-in">
          <a href="/" className="brand">
            <img src="/logo-mark.png" alt="mlnay" />
            <b>mlnay</b>
            <span>· 慕岚奈</span>
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main className="wrap">
        <div className="py-10 sm:py-14">
          <p className="text-[13px] tracking-[0.14em] text-[var(--muted)]">X 平台 · 免费工具</p>
          <h1 className="mt-3 text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
            X 工具箱，
            <br />
            <span className="text-[var(--accent)]">打开就能用。</span>
          </h1>
          <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--muted)]">
            视频下载、蓝V海报、图片水印、AI 改写、账号速览、限流检查——小工具，
            不登录、不绑卡、不填 API Key。AI 改写每人每天免费 2 次，额度写在明处，用完自动停。
          </p>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            {TOOLS.map(([href, label]) => (
              <a key={href} href={href} className="py-1 font-medium no-underline hover:text-[var(--accent)] hover:underline hover:underline-offset-4">
                {label}
              </a>
            ))}
          </div>
        </div>

        <div>
          <VideoTool />
          <PosterTool />
          <WatermarkTool />
          <RewriteTool />
          <UserTool />
          <ShadowbanTool />
        </div>

        <div className="border-t border-[var(--line)] py-8 text-sm leading-relaxed text-[var(--muted)]">
          <p className="mb-2 font-semibold text-[var(--ink)]">使用须知</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>下载、海报、水印请只用于你有权使用的内容；二次传播请保留原作者署名。</li>
            <li>AI 改写生成的是草稿，发布前请自己读一遍、加上你的观点，别整段搬运。</li>
            <li>限流检查是启发式推断，仅供参考，不代表 X 官方判定。</li>
            <li>本站不收集账号、不存你的输入；AI 改写按 IP 计数限流，计数次日清零。</li>
          </ul>
        </div>

        <footer>
          <p className="motto">先爬山，再出海。</p>
          <p>mlnay 取自 <span lang="en">Mountains Love Nomad Architect Yang</span>，谐音「没来呢」。</p>
          <p><a href="mailto:yang@mlnay.com">联系</a></p>
          <p>免费 · 无需登录 · 开源工具免费，规则从零自建。本站与 X Corp. 无关。</p>
        </footer>
      </main>

      <nav className="bottombar" aria-label="底栏导航">
        <div className="tabs">
          {TABS.map((t) => (
            <a key={t.label} href={t.href} className={t.label === 'X 工具' ? 'on' : ''} aria-current={t.label === 'X 工具' ? 'page' : undefined}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={t.d} /></svg>
              {t.label}
            </a>
          ))}
        </div>
      </nav>
    </>
  )
}
