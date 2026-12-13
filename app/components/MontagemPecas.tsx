'use client'

import { useEffect, useState } from 'react'
import { listarPecasDaObra } from '@/lib/services/catalogo'
import { nomeLocalizacao } from '@/lib/localizacao'
import type { CatalogoPeca } from '@/lib/types'
import type { MontagemSelecionada } from '@/lib/services/montagem'
import { IconMinus, IconPlus, IconSearch } from './icons'
import { Card, CardTitle, inputClass } from './ui'

export function MontagemPecas({ obraId, value, onChange, reservados = [], offline = false }: { obraId: string | null; value: MontagemSelecionada[]; onChange: (items: MontagemSelecionada[]) => void; reservados?: MontagemSelecionada[]; offline?: boolean }) {
  const [pecas, setPecas] = useState<CatalogoPeca[]>([])
  const [busca, setBusca] = useState('')
  const [pavimento, setPavimento] = useState('')

  const [doCache, setDoCache] = useState(false)

  useEffect(() => {
    if (!obraId) return
    const chaveCache = `catalogo_pecas:${obraId}`
    void listarPecasDaObra(obraId)
      .then((lista) => {
        setPecas(lista)
        setDoCache(false)
        try { localStorage.setItem(chaveCache, JSON.stringify(lista)) } catch {}
      })
      .catch(() => {
        try {
          const guardadas = JSON.parse(localStorage.getItem(chaveCache) || 'null') as CatalogoPeca[] | null
          setPecas(guardadas ?? [])
          setDoCache(Boolean(guardadas))
        } catch {
          setPecas([])
        }
      })
  }, [obraId])
  const selecionada = (id: string) => value.find((item) => item.obra_peca_id === id)?.quantidade ?? 0
  const reservada = (id: string) => reservados.find((item) => item.obra_peca_id === id)?.quantidade ?? 0
  const disponivel = (peca: CatalogoPeca) => Number(peca.quantidade_pendente) + reservada(peca.id)
  const mudar = (peca: CatalogoPeca, quantidade: number) => {
    const limite = disponivel(peca)
    const proxima = Math.max(0, Math.min(limite, quantidade))
    onChange(proxima === 0 ? value.filter((item) => item.obra_peca_id !== peca.id) : [...value.filter((item) => item.obra_peca_id !== peca.id), { obra_peca_id: peca.id, quantidade: proxima }])
  }
  const filtradas = pecas.filter((peca) => (disponivel(peca) > 0 || selecionada(peca.id) > 0) && (!busca || peca.codigo.toLowerCase().includes(busca.toLowerCase())) && (!pavimento || nomeLocalizacao(peca.obra_localizacoes) === pavimento))
  const volume = value.reduce((total, item) => total + item.quantidade * Number(pecas.find((peca) => peca.id === item.obra_peca_id)?.volume_unitario_m3 ?? 0), 0)
  const pavimentos = [...new Set(pecas.map((peca) => nomeLocalizacao(peca.obra_localizacoes)).filter(Boolean))]
  if (!obraId) return <Card className="print:hidden"><CardTitle description="Selecione uma obra cadastrada para lançar peças.">Peças montadas no dia</CardTitle></Card>
  const total = value.reduce((sum, item) => sum + item.quantidade, 0)
  return <Card className="print:hidden">
    <CardTitle description="A confirmação exige conexão e debita o saldo no servidor.">Peças montadas no dia</CardTitle>
    {(offline || doCache) && <p role="status" className="mb-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">Sem conexão: o saldo exibido é o da última consulta. As peças serão enviadas como rascunho quando a internet voltar e o débito acontece ao confirmar o diário.</p>}
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="relative"><IconSearch size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" /><input value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Buscar código" aria-label="Buscar código" className={`${inputClass} pl-9`} /></div>
      <select value={pavimento} onChange={(event) => setPavimento(event.target.value)} aria-label="Pavimento" className={inputClass}><option value="">Todos os pavimentos</option>{pavimentos.map((item) => <option key={item}>{item}</option>)}</select>
    </div>
    <div className="mt-3 max-h-80 divide-y divide-line overflow-y-auto rounded-lg border border-line">
      {filtradas.length === 0 && <p className="p-4 text-center text-sm text-ink-subtle">Nenhuma peça disponível para o filtro.</p>}
      {filtradas.map((peca) => {
        const quantidade = selecionada(peca.id)
        return <article key={peca.id} className={`flex items-center justify-between gap-3 px-3 py-2.5 ${quantidade > 0 ? 'bg-brand-500/10' : ''}`}>
          <div className="min-w-0"><p className="font-medium text-ink">{peca.codigo}</p><p className="truncate text-xs text-ink-muted">{nomeLocalizacao(peca.obra_localizacoes)} · {peca.tipo} · {disponivel(peca)} disponíveis</p></div>
          <div className="flex shrink-0 items-center gap-1">
            <button type="button" aria-label={`Diminuir ${peca.codigo}`} disabled={quantidade === 0} onClick={() => mudar(peca, quantidade - 1)} className="flex h-9 w-9 items-center justify-center rounded-md border border-line-strong text-ink-muted hover:bg-surface-2 hover:text-ink disabled:opacity-40"><IconMinus size={16} /></button>
            <span className="min-w-8 text-center font-semibold tabular-nums" aria-live="polite">{quantidade}</span>
            <button type="button" aria-label={`Aumentar ${peca.codigo}`} onClick={() => mudar(peca, quantidade + 1)} className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-600 text-white hover:bg-brand-500"><IconPlus size={16} /></button>
          </div>
        </article>
      })}
    </div>
    <p className="mt-3 flex items-center justify-between rounded-lg bg-surface-2 px-4 py-3 text-sm"><span className="text-ink-muted">{total} un. selecionadas</span><span className="font-semibold tabular-nums text-ink">{volume.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m³</span></p>
  </Card>
}
