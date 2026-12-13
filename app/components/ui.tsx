import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { IconAlert, IconArrowLeft, IconCheck, IconInfo, IconSpinner, IconX } from './icons'

export const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ')

type Variant = 'primary' | 'secondary' | 'ghost' | 'success' | 'danger' | 'danger-outline'
type Size = 'sm' | 'md' | 'lg'

const variants: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-500 shadow-sm shadow-black/30',
  secondary: 'border border-line-strong bg-surface-2 text-ink hover:border-brand-500/60 hover:bg-surface-2/70',
  ghost: 'text-ink-muted hover:bg-surface-2 hover:text-ink',
  success: 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-sm shadow-black/30',
  danger: 'bg-red-600 text-white hover:bg-red-500',
  'danger-outline': 'border border-red-500/50 text-red-300 hover:bg-red-500/10',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm gap-1.5',
  md: 'h-11 px-4 text-sm gap-2',
  lg: 'h-12 px-5 text-base gap-2',
}

export function buttonClass(variant: Variant = 'primary', size: Size = 'md', block = false) {
  return cx('inline-flex items-center justify-center rounded-lg font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 print:hidden', variants[variant], sizes[size], block && 'w-full')
}

type ButtonStyle = { variant?: Variant; size?: Size; block?: boolean; loading?: boolean }

export function Button({ variant, size, block, loading, className, children, disabled, type = 'button', ...props }: ComponentProps<'button'> & ButtonStyle) {
  return <button type={type} disabled={disabled || loading} className={cx(buttonClass(variant, size, block), className)} {...props}>{loading && <IconSpinner size={16} />}{children}</button>
}

export function ButtonLink({ variant, size, block, className, ...props }: ComponentProps<typeof Link> & ButtonStyle) {
  return <Link className={cx(buttonClass(variant, size, block), className)} {...props} />
}

export function ButtonAnchor({ variant, size, block, className, ...props }: ComponentProps<'a'> & ButtonStyle) {
  return <a className={cx(buttonClass(variant, size, block), className)} {...props} />
}

export function Page({ children, width = 'lg', className }: { children: ReactNode; width?: 'sm' | 'md' | 'lg' | 'xl'; className?: string }) {
  const max = { sm: 'max-w-lg', md: 'max-w-3xl', lg: 'max-w-5xl', xl: 'max-w-6xl' }[width]
  return <main className={cx('px-4 py-6 md:px-8 md:py-10 print:p-0', className)}><div className={cx('mx-auto w-full space-y-6', max)}>{children}</div></main>
}

export function PageHeader({ eyebrow, title, description, actions, back }: { eyebrow?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return <header className="space-y-4 print:hidden">
    {back && <Link href={back.href} className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink"><IconArrowLeft size={16} />{back.label}</Link>}
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-400">{eyebrow}</p>}
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink md:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  </header>
}

export function Card({ children, className, as: Tag = 'section' }: { children: ReactNode; className?: string; as?: 'section' | 'article' | 'div' }) {
  return <Tag className={cx('rounded-xl border border-line bg-surface p-5 shadow-sm shadow-black/20', className)}>{children}</Tag>
}

export function CardTitle({ children, description, step }: { children: ReactNode; description?: ReactNode; step?: number }) {
  return <div className="mb-5 flex items-start gap-3">
    {step !== undefined && <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand-800 text-xs font-semibold text-brand-200 print:hidden">{step}</span>}
    <div>
      <h2 className="text-base font-semibold text-ink print:text-black">{children}</h2>
      {description && <p className="mt-0.5 text-sm text-ink-muted print:hidden">{description}</p>}
    </div>
  </div>
}

export const inputClass = 'block w-full rounded-lg border border-line-strong bg-field px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle transition-colors hover:border-ink-subtle focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 disabled:opacity-60 print:rounded-none print:border-0 print:border-b print:border-gray-300 print:bg-transparent print:px-0 print:text-black'

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={cx('block', className)}>
    <span className="mb-1.5 block text-sm font-medium text-ink-muted print:text-gray-600">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-ink-subtle print:hidden">{hint}</span>}
  </label>
}

type Tone = 'error' | 'info' | 'success' | 'warning'

const tones: Record<Tone, { box: string; icon: ReactNode }> = {
  error: { box: 'border-red-500/40 bg-red-500/10 text-red-200', icon: <IconAlert className="text-red-400" /> },
  warning: { box: 'border-amber-500/40 bg-amber-500/10 text-amber-100', icon: <IconAlert className="text-amber-400" /> },
  info: { box: 'border-brand-500/40 bg-brand-500/10 text-brand-200', icon: <IconInfo className="text-brand-400" /> },
  success: { box: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100', icon: <IconCheck className="text-emerald-400" /> },
}

export function Alert({ tone = 'info', children, action, onClose }: { tone?: Tone; children: ReactNode; action?: ReactNode; onClose?: () => void }) {
  return <div role={tone === 'error' ? 'alert' : 'status'} className={cx('flex items-start gap-3 rounded-lg border p-3.5 text-sm print:hidden', tones[tone].box)}>
    <span className="mt-px shrink-0">{tones[tone].icon}</span>
    <div className="min-w-0 flex-1">{children}</div>
    {action}
    {onClose && <button type="button" aria-label="Fechar mensagem" onClick={onClose} className="-m-1 shrink-0 rounded p-1.5 opacity-70 hover:opacity-100"><IconX size={16} /></button>}
  </div>
}

export function StatCard({ label, value }: { label: string; value: ReactNode }) {
  return <div className="rounded-xl border border-line bg-surface p-4">
    <p className="text-xs font-medium text-ink-muted">{label}</p>
    <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight text-ink">{value}</p>
  </div>
}

const badgeTones = {
  neutral: 'bg-slate-500/15 text-slate-300 ring-slate-500/30',
  brand: 'bg-brand-500/15 text-brand-300 ring-brand-500/30',
  success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
  warning: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
  danger: 'bg-red-500/15 text-red-300 ring-red-500/30',
}

export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof badgeTones; children: ReactNode }) {
  return <span className={cx('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset print:bg-transparent print:text-black print:ring-black/40', badgeTones[tone])}>{children}</span>
}

const statusLabels: Record<string, { label: string; tone: keyof typeof badgeTones }> = {
  rascunho: { label: 'Rascunho', tone: 'warning' },
  confirmado: { label: 'Confirmado', tone: 'success' },
  cancelado: { label: 'Cancelado', tone: 'danger' },
  legado: { label: 'Legado', tone: 'neutral' },
}

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const info = statusLabels[status ?? 'legado'] ?? { label: status ?? 'Legado', tone: 'neutral' as const }
  return <Badge tone={info.tone}>{info.label}</Badge>
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center rounded-xl border border-dashed border-line-strong px-6 py-14 text-center">
    {icon && <span className="mb-3 text-ink-subtle">{icon}</span>}
    <p className="font-medium text-ink">{title}</p>
    {description && <p className="mt-1 max-w-sm text-sm text-ink-muted">{description}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
}

export function LoadingState({ label }: { label: string }) {
  return <div role="status" className="flex min-h-[50vh] items-center justify-center gap-3 text-sm text-ink-muted"><IconSpinner size={20} className="text-brand-400" />{label}</div>
}

export const tableClass = 'w-full text-left text-sm'
export const theadClass = 'border-b border-line text-xs font-medium uppercase tracking-wide text-ink-subtle [&_th]:px-3 [&_th]:py-2.5 [&_th]:font-medium'
export const rowClass = 'border-b border-line/70 last:border-0 hover:bg-surface-2/50 [&_td]:px-3 [&_td]:py-2.5'

