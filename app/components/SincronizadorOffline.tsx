'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { EVENTO_FILA, lerFila, sincronizarFila, type ResultadoSincronizacao } from '@/lib/fila-offline'
import { IconCheck, IconCloud, IconRefresh, IconSpinner, IconX } from './icons'

export function SincronizadorOffline() {
  const pathname = usePathname()
  const [pendentes, setPendentes] = useState(0)
  const [online, setOnline] = useState(true)
  const [sincronizando, setSincronizando] = useState(false)
  const [resultado, setResultado] = useState<ResultadoSincronizacao | null>(null)

  const paginaDeLogin = pathname === '/login'

  const sincronizar = useCallback(async () => {
    if (paginaDeLogin || !navigator.onLine || lerFila().length === 0) return
    setSincronizando(true)
    try {
      const atual = await sincronizarFila()
      if (atual.enviados > 0 || atual.falhas > 0 || atual.descartados > 0) setResultado(atual)
    } finally {
      setSincronizando(false)
    }
  }, [paginaDeLogin])

  useEffect(() => {
    const atualizar = () => {
      setPendentes(lerFila().length)
      setOnline(navigator.onLine)
    }
    const aoConectar = () => {
      atualizar()
      void sincronizar()
    }
    const timer = window.setTimeout(atualizar, 0)
    window.addEventListener(EVENTO_FILA, atualizar)
    window.addEventListener('storage', atualizar)
    window.addEventListener('offline', atualizar)
    window.addEventListener('online', aoConectar)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener(EVENTO_FILA, atualizar)
      window.removeEventListener('storage', atualizar)
      window.removeEventListener('offline', atualizar)
      window.removeEventListener('online', aoConectar)
    }
  }, [sincronizar])

  useEffect(() => {
    const timer = window.setTimeout(() => void sincronizar(), 0)
    return () => window.clearTimeout(timer)
  }, [pathname, sincronizar])

  if (paginaDeLogin || (pendentes === 0 && !resultado)) return null

  const mensagemResultado = resultado && [
    resultado.enviados > 0 && `${resultado.enviados} diário(s) enviado(s) ao servidor.`,
    resultado.comPecas > 0 && 'As peças foram salvas como rascunho: abra o diário e confirme para debitar o saldo.',
    resultado.descartados > 0 && `${resultado.descartados} diário(s) descartado(s): a obra foi excluída.`,
    resultado.falhas > 0 && `${resultado.falhas} diário(s) não foram enviados e continuam guardados no celular.`,
  ].filter(Boolean).join(' ')

  return <div role="status" className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-md items-start gap-3 rounded-xl border border-line-strong bg-surface p-3.5 text-sm text-ink shadow-lg print:hidden">
    <span className="mt-px shrink-0 text-amber-300">{sincronizando ? <IconSpinner size={18} /> : resultado && resultado.falhas === 0 && resultado.descartados === 0 ? <IconCheck size={18} className="text-emerald-300" /> : <IconCloud size={18} />}</span>
    <div className="min-w-0 flex-1">
      {sincronizando
        ? `Enviando ${pendentes} diário(s) guardado(s) no celular...`
        : mensagemResultado || (online
          ? `${pendentes} diário(s) guardado(s) no celular aguardando envio.`
          : `Sem conexão: ${pendentes} diário(s) guardado(s) no celular. O envio será automático quando a internet voltar.`)}
    </div>
    {!sincronizando && online && pendentes > 0 && <button type="button" onClick={() => { setResultado(null); void sincronizar() }} aria-label="Enviar agora" className="-m-1 shrink-0 rounded p-1.5 text-ink-muted hover:text-ink"><IconRefresh size={16} /></button>}
    {resultado && <button type="button" onClick={() => setResultado(null)} aria-label="Fechar aviso" className="-m-1 shrink-0 rounded p-1.5 text-ink-muted hover:text-ink"><IconX size={16} /></button>}
  </div>
}
