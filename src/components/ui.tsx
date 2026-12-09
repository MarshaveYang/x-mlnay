import type { ReactNode } from 'react'

export function ToolCard({
  id,
  no,
  title,
  desc,
  children,
}: {
  id: string
  no: string
  title: string
  desc: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-2xl border border-[var(--line)] bg-[var(--sheet)] p-5 shadow-[0_1px_0_#1c3b2a14,0_12px_32px_-24px_#1c3b2a55] sm:p-7"
    >
      <div className="mb-1 flex items-baseline gap-3">
        <span className="font-mono text-xs font-bold tracking-widest text-[var(--amber)]">{no}</span>
        <h2 className="text-xl font-bold tracking-tight text-[var(--deep)]">{title}</h2>
      </div>
      <p className="mb-5 text-sm text-[var(--muted)]">{desc}</p>
      {children}
    </section>
  )
}

export function InputRow({
  value,
  onChange,
  placeholder,
  button,
  onSubmit,
  busy,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  button: string
  onSubmit: () => void
  busy: boolean
}) {
  return (
    <form
      className="flex flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-h-11 flex-1 rounded-lg border border-[var(--line)] bg-white/70 px-3.5 text-[15px] outline-none placeholder:text-[var(--muted)]/70 focus:border-[var(--green)] focus:ring-2 focus:ring-[#2f5d4333]"
      />
      <button
        type="submit"
        disabled={busy}
        className="min-h-11 shrink-0 rounded-lg border-[1.5px] border-[var(--deep)] bg-[var(--deep)] px-5 font-semibold text-[var(--paper)] transition hover:bg-[var(--green)] disabled:cursor-wait disabled:opacity-60"
      >
        {busy ? '处理中…' : button}
      </button>
    </form>
  )
}

export function ErrorNote({ msg }: { msg: string }) {
  return (
    <p className="mt-4 rounded-lg border border-[#9a520a55] bg-[#9a520a14] px-3.5 py-2.5 text-sm text-[#7a4108]">
      {msg}
    </p>
  )
}

export function VerifiedBadge() {
  return (
    <svg viewBox="0 0 24 24" className="inline h-4 w-4 shrink-0 align-[-2px]" aria-label="已认证">
      <path
        fill="#1d9bf0"
        d="M12 1.7l2.5 2 3.2-.3 1.1 3 3 1.2-1.2 3 1.2 3-3 1.2-1.1 3-3.2-.3-2.5 2-2.5-2-3.2.3-1.1-3-3-1.2 1.2-3L2.2 7.6l3-1.2 1.1-3 3.2.3z"
      />
      <path fill="#fff" d="M10.6 15.6l-3-3 1.4-1.4 1.6 1.6 4.4-4.4 1.4 1.4z" />
    </svg>
  )
}
