'use client'

import { useEffect, useId, useRef } from 'react'
import { buttonClass } from './ui'

type ConfirmDialogProps = {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  busy?: boolean
  danger?: boolean
  confirmDisabled?: boolean
  children?: React.ReactNode
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmDialog({ open, title, description, confirmLabel, busy = false, danger = false, confirmDisabled = false, children, onCancel, onConfirm }: ConfirmDialogProps) {
  const titleId = useId()
  const descriptionId = useId()
  const cancelButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    cancelButton.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [busy, onCancel, open])

  if (!open) return null

  return <div className="fixed inset-0 z-50 flex items-end bg-black/60 p-4 backdrop-blur-sm sm:items-center sm:justify-center" role="presentation">
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={descriptionId} className="w-full max-w-md rounded-xl border border-line-strong bg-surface p-6 shadow-2xl shadow-black/50">
      <h2 id={titleId} className="text-lg font-semibold text-ink">{title}</h2>
      <p id={descriptionId} className="mt-2 text-sm leading-6 text-ink-muted">{description}</p>
      {children}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button ref={cancelButton} type="button" disabled={busy} onClick={onCancel} className={buttonClass('secondary')}>Voltar</button>
        <button type="button" disabled={busy || confirmDisabled} onClick={onConfirm} className={buttonClass(danger ? 'danger' : 'success')}>{busy ? 'Processando...' : confirmLabel}</button>
      </div>
    </div>
  </div>
}
