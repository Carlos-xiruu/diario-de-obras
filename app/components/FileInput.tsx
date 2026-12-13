'use client'

import { IconSheet } from './icons'

export function FileInput({ accept, file, onChange }: { accept: string; file: File | null; onChange: (file: File | null) => void }) {
  return <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-line-strong bg-field px-4 py-2.5 text-sm text-ink-muted transition-colors hover:border-brand-500/60 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-400">
    <IconSheet size={18} className="shrink-0 text-brand-400" />
    <span className="truncate">{file ? file.name : 'Selecionar planilha .xlsx'}</span>
    <input type="file" accept={accept} onChange={(event) => onChange(event.target.files?.[0] ?? null)} className="sr-only" />
  </label>
}
