'use client'

import { useParams } from 'next/navigation'
import { useState } from 'react'
import { Alert, Button, Card, Page, PageHeader, StatCard, rowClass, tableClass, theadClass } from '@/app/components/ui'
import { FileInput } from '@/app/components/FileInput'

type Resultado = { preview: { totals: { registros: number; quantidade: number; volume_m3: number }; errors: { line: number; message: string }[] }; resumo: Record<string, number>; reconciliacao: { line: number; codigo: string; pavimento: string; tipo: string; quantidade: number; data: string; status: string }[]; notice: string }

export default function HistoricoImportacaoPage() {
  const { id } = useParams<{ id: string }>(); const [arquivo, setArquivo] = useState<File | null>(null); const [resultado, setResultado] = useState<Resultado | null>(null); const [erro, setErro] = useState<string | null>(null); const [processando, setProcessando] = useState(false)
  async function enviar() { if (!arquivo) return; setProcessando(true); setErro(null); try { const body = new FormData(); body.set('arquivo', arquivo); const response = await fetch(`/api/obras/${id}/historico/preview`, { method: 'POST', body }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error); setResultado(payload) } catch (error) { setResultado(null); setErro(error instanceof Error ? error.message : 'Não foi possível validar a planilha.') } finally { setProcessando(false) } }
  return <Page width="xl">
    <PageHeader back={{ href: `/obras/${id}/pecas`, label: 'Catálogo de peças' }} eyebrow="Conciliação segura" title="Histórico de montagem" />
    <Card>
      <p className="text-sm text-ink-muted">Somente a aba <strong className="text-ink">Diario de Montagem</strong> é lida. Esta etapa não grava dados, não altera os diários legados e não debita o catálogo.</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <FileInput accept=".xlsx" file={arquivo} onChange={(file) => { setArquivo(file); setResultado(null) }} />
        <Button disabled={!arquivo} loading={processando} onClick={enviar} className="shrink-0">{processando ? 'Validando...' : 'Gerar prévia'}</Button>
      </div>
      {erro && <div className="mt-4"><Alert tone="error">{erro}</Alert></div>}
    </Card>
    {resultado && <>
      <Alert tone="warning"><span className="font-medium">{resultado.notice}</span></Alert>
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">{Object.entries(resultado.resumo).map(([label, value]) => <StatCard key={label} label={label.replaceAll('_', ' ')} value={value} />)}</section>
      <Card className="p-0">
        <p className="border-b border-line px-5 py-3 text-sm text-ink-muted">{resultado.preview.totals.registros} registros, {resultado.preview.totals.quantidade} unidades e {resultado.preview.totals.volume_m3.toLocaleString('pt-BR')} m³ lidos.</p>
        <div className="overflow-x-auto px-2">
          <table className={tableClass}><thead className={theadClass}><tr><th>Linha</th><th>Data</th><th>Pavimento</th><th>Código</th><th>Tipo</th><th className="text-right">Qtd.</th><th>Situação</th></tr></thead><tbody>{resultado.reconciliacao.map((item) => <tr key={item.line} className={rowClass}><td className="tabular-nums text-ink-subtle">{item.line}</td><td>{item.data}</td><td>{item.pavimento}</td><td className="font-medium text-ink">{item.codigo}</td><td>{item.tipo || '-'}</td><td className="text-right tabular-nums">{item.quantidade}</td><td>{item.status}</td></tr>)}</tbody></table>
        </div>
        {resultado.preview.errors.length > 0 && <div className="border-t border-line p-4"><Alert tone="error">{resultado.preview.errors.length} inconsistência(s) de planilha encontrada(s).</Alert></div>}
      </Card>
    </>}
  </Page>
}
