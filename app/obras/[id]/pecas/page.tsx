"use client";

import { Alert, Badge, Button, ButtonLink, Card, CardTitle, Page, PageHeader, StatCard, inputClass, rowClass, tableClass, theadClass } from '@/app/components/ui'
import { FileInput } from '@/app/components/FileInput'
import { BotaoPdf } from '@/app/components/BotaoPdf'
import { IconCheck, IconSearch, IconSheet } from '@/app/components/icons'
import { useEffect, useEffectEvent, useState } from 'react'
import { useParams } from 'next/navigation'
import { getErrorMessage } from '@/lib/errors'
import { nomeLocalizacao } from '@/lib/localizacao'
import { canManageObras } from '@/lib/permissions'
import { buscarAcessoAtual } from '@/lib/services/acessos'
import { listarImportacoesDaObra, listarPecasDaObra } from '@/lib/services/catalogo'
import { buscarObra } from '@/lib/services/obras'
import type { CatalogoImportacao, CatalogoPeca, Obra, PapelUsuario } from '@/lib/types'

const PAGE_SIZE = 25

type Preview = {
  totals: { grupos: number; quantidade_prevista: number; volume_previsto_m3: number }
  locations: string[]
  types: string[]
  errors: { line: number; message: string }[]
  warnings?: string[]
  sheetName?: string
  columns?: Record<string, string>
}

const NOMES_COLUNAS: Record<string, string> = { pavimento: 'Pavimento', tipo: 'Tipo', codigo: 'Código', quantidade: 'Quantidade', volumeUnitario: 'Volume unitário', volumeTotal: 'Volume total' }

export default function PecasDaObraPage() {
  const params = useParams<{ id: string }>()
  const obraId = params.id
  const [obra, setObra] = useState<Obra | null>(null)
  const [pecas, setPecas] = useState<CatalogoPeca[]>([])
  const [importacoes, setImportacoes] = useState<CatalogoImportacao[]>([])
  const [papel, setPapel] = useState<PapelUsuario | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [hash, setHash] = useState<string | null>(null)
  const [processando, setProcessando] = useState(false)
  const [busca, setBusca] = useState('')
  const [pavimento, setPavimento] = useState('')
  const [tipo, setTipo] = useState('')
  const [situacao, setSituacao] = useState('')
  const [pagina, setPagina] = useState(1)

  const carregar = async () => {
    try {
      setErro(null)
      const [obraAtual, acesso, pecasAtuais, importacoesAtuais] = await Promise.all([
        buscarObra(obraId), buscarAcessoAtual(), listarPecasDaObra(obraId), listarImportacoesDaObra(obraId),
      ])
      setObra(obraAtual)
      setPapel(acesso?.ativo ? acesso.papel : null)
      setPecas(pecasAtuais)
      setImportacoes(importacoesAtuais)
    } catch (error) {
      setErro(getErrorMessage(error, 'Não foi possível carregar o catálogo desta obra.'))
    }
  }
  const carregarAoAbrir = useEffectEvent(() => { void carregar() })

  useEffect(() => {
    const timer = window.setTimeout(() => { carregarAoAbrir() }, 0)
    return () => window.clearTimeout(timer)
  }, [obraId])

  const enviarParaPrevia = async () => {
    if (!arquivo) return
    setProcessando(true)
    setErro(null)
    try {
      const formData = new FormData()
      formData.set('arquivo', arquivo)
      const response = await fetch(`/api/obras/${obraId}/catalogo/preview`, { method: 'POST', body: formData })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error)
      setPreview(payload.preview)
      setHash(payload.hash)
    } catch (error) {
      setPreview(null)
      setHash(null)
      setErro(getErrorMessage(error, 'Não foi possível validar a planilha.'))
    } finally {
      setProcessando(false)
    }
  }

  const confirmarImportacao = async () => {
    if (!arquivo || !hash || !preview || preview.errors.length > 0) return
    setProcessando(true)
    setErro(null)
    try {
      const formData = new FormData()
      formData.set('arquivo', arquivo)
      formData.set('hash', hash)
      const response = await fetch(`/api/obras/${obraId}/catalogo/confirmar`, { method: 'POST', body: formData })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error)
      setPreview(null)
      setHash(null)
      setArquivo(null)
      await carregar()
    } catch (error) {
      setErro(getErrorMessage(error, 'Não foi possível confirmar a importação.'))
    } finally {
      setProcessando(false)
    }
  }

  const pavimentos = [...new Set(pecas.map((peca) => nomeLocalizacao(peca.obra_localizacoes)).filter(Boolean) as string[])].sort()
  const tipos = [...new Set(pecas.map((peca) => peca.tipo))].sort()
  const filtradas = pecas.filter((peca) => (
    (!busca || peca.codigo.toLowerCase().includes(busca.toLowerCase()))
    && (!pavimento || nomeLocalizacao(peca.obra_localizacoes) === pavimento)
    && (!tipo || peca.tipo === tipo)
    && (!situacao || (situacao === 'disponiveis' && Number(peca.quantidade_montada) === 0) || (situacao === 'parciais' && Number(peca.quantidade_montada) > 0 && Number(peca.quantidade_pendente) > 0) || (situacao === 'concluidas' && Number(peca.quantidade_pendente) === 0))
  ))
  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / PAGE_SIZE))
  const itensPagina = filtradas.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE)
  const resumo = pecas.reduce((total, peca) => ({ quantidade: total.quantidade + Number(peca.quantidade_prevista), volume: total.volume + Number(peca.volume_total_previsto_m3) }), { quantidade: 0, volume: 0 })

  return <Page width="xl">
    <PageHeader
      back={{ href: '/', label: 'Obras' }}
      eyebrow="Catálogo de peças"
      title={obra?.nome_obra ?? 'Carregando obra...'}
      actions={<ButtonLink href={`/obras/${obraId}/historico-importacao`} variant="secondary"><IconSheet size={16} />Histórico Excel</ButtonLink>}
    />
    {erro && <Alert tone="error">{erro}</Alert>}
    <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <StatCard label="Previstas" value={resumo.quantidade.toLocaleString('pt-BR')} />
      <StatCard label="Volume previsto" value={`${resumo.volume.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m³`} />
      <StatCard label="Pavimentos" value={pavimentos.length.toString()} />
      <StatCard label="Tipos" value={tipos.length.toString()} />
    </section>
    {canManageObras(papel) && <Card>
      <CardTitle description="Planilha .xlsx com uma linha por peça e as colunas pavimento, código, quantidade e volume (tipo é opcional). A importação só é gravada depois da confirmação da prévia.">Importar planilha de peças</CardTitle>
      <div className="mb-4"><BotaoPdf url="/api/catalogo/modelo" nomePadrao="modelo-pecas.xlsx" tipo="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" rotuloArquivo="planilha" variant="secondary" size="sm">Baixar planilha modelo</BotaoPdf></div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <FileInput accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" file={arquivo} onChange={(file) => { setArquivo(file); setPreview(null); setHash(null) }} />
        <Button disabled={!arquivo} loading={processando && !preview} onClick={enviarParaPrevia} className="shrink-0">{processando && !preview ? 'Validando...' : 'Validar planilha'}</Button>
      </div>
      {preview && <div className="mt-5 rounded-lg border border-line bg-field p-4">
        <p className="font-medium text-ink">Prévia: {preview.totals.grupos} grupos, {preview.totals.quantidade_prevista} unidades, {preview.totals.volume_previsto_m3.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m³</p>
        <p className="mt-1 text-sm text-ink-muted">{preview.locations.length} pavimentos e {preview.types.length} tipos identificados{preview.sheetName ? ` na aba "${preview.sheetName}"` : ''}.</p>
        {preview.columns && <p className="mt-1 text-xs text-ink-subtle">Colunas reconhecidas: {Object.entries(preview.columns).map(([campo, coluna]) => `${NOMES_COLUNAS[campo] ?? campo} = "${coluna}"`).join(' · ')}</p>}
        {preview.warnings && preview.warnings.length > 0 && <div className="mt-3"><Alert tone="warning"><ul className="space-y-0.5">{preview.warnings.map((aviso) => <li key={aviso}>{aviso}</li>)}</ul></Alert></div>}
        {preview.errors.length > 0
          ? <div className="mt-3"><Alert tone="error"><ul className="space-y-0.5">{preview.errors.slice(0, 8).map((item) => <li key={`${item.line}-${item.message}`}>Linha {item.line}: {item.message}</li>)}</ul></Alert></div>
          : <Button variant="success" block loading={processando} onClick={confirmarImportacao} className="mt-4"><IconCheck size={17} />Confirmar importação</Button>}
      </div>}
    </Card>}
    <Card className="p-0">
      <div className="grid gap-3 border-b border-line p-4 md:grid-cols-4">
        <div className="relative"><IconSearch size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle" /><input value={busca} onChange={(event) => { setBusca(event.target.value); setPagina(1) }} placeholder="Buscar código" aria-label="Buscar código" className={`${inputClass} pl-9`} /></div>
        <select value={pavimento} aria-label="Pavimento" onChange={(event) => { setPavimento(event.target.value); setPagina(1) }} className={inputClass}><option value="">Todos os pavimentos</option>{pavimentos.map((item) => <option key={item}>{item}</option>)}</select>
        <select value={tipo} aria-label="Tipo" onChange={(event) => { setTipo(event.target.value); setPagina(1) }} className={inputClass}><option value="">Todos os tipos</option>{tipos.map((item) => <option key={item}>{item}</option>)}</select>
        <select value={situacao} aria-label="Situação" onChange={(event) => { setSituacao(event.target.value); setPagina(1) }} className={inputClass}><option value="">Todas as situações</option><option value="disponiveis">Disponíveis</option><option value="parciais">Parciais</option><option value="concluidas">Concluídas</option></select>
      </div>
      <div className="grid gap-3 p-4 md:hidden">{itensPagina.map((peca) => <PieceCard key={peca.id} peca={peca} />)}</div>
      <div className="hidden overflow-x-auto px-2 md:block">
        <table className={tableClass}><thead className={theadClass}><tr><th>Código</th><th>Pavimento</th><th>Tipo</th><th>Situação</th><th className="text-right">Prev.</th><th className="text-right">Unit.</th><th className="text-right">Total</th><th className="text-right">Pendente</th></tr></thead><tbody>{itensPagina.map((peca) => <tr key={peca.id} className={rowClass}><td className="font-medium text-ink">{peca.codigo}</td><td>{nomeLocalizacao(peca.obra_localizacoes)}</td><td>{peca.tipo}</td><td><SituacaoBadge peca={peca} /></td><td className="text-right tabular-nums">{peca.quantidade_prevista}</td><td className="text-right tabular-nums">{Number(peca.volume_unitario_m3).toLocaleString('pt-BR')} m³</td><td className="text-right tabular-nums">{Number(peca.volume_total_previsto_m3).toLocaleString('pt-BR')} m³</td><td className="text-right tabular-nums">{peca.quantidade_pendente}</td></tr>)}</tbody></table>
      </div>
      {filtradas.length === 0 && <p className="p-8 text-center text-sm text-ink-subtle">Nenhuma peça encontrada para os filtros selecionados.</p>}
      <div className="flex items-center justify-between border-t border-line px-4 py-3 text-sm text-ink-muted"><span>{filtradas.length} peças</span><div className="flex items-center gap-2"><Button size="sm" variant="secondary" disabled={pagina === 1} onClick={() => setPagina((current) => current - 1)}>Anterior</Button><span className="px-2 tabular-nums">{pagina} / {totalPaginas}</span><Button size="sm" variant="secondary" disabled={pagina === totalPaginas} onClick={() => setPagina((current) => current + 1)}>Próxima</Button></div></div>
    </Card>
    {importacoes.length > 0 && <Card><CardTitle>Histórico de importações</CardTitle><ul className="divide-y divide-line text-sm">{importacoes.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 py-2.5"><span className="text-ink">Revisão {item.revisao}: <span className="text-ink-muted">{item.nome_arquivo}</span></span><Badge tone={item.status === 'aplicada' ? 'success' : 'neutral'}>{item.status === 'aplicada' ? 'Aplicada' : 'Substituída'}</Badge></li>)}</ul></Card>}
  </Page>
}

function situacaoDa(peca: CatalogoPeca) {
  const montado = Number(peca.quantidade_montada)
  if (montado === 0) return { label: 'Disponível', tone: 'brand' as const }
  if (Number(peca.quantidade_pendente) === 0) return { label: 'Concluída', tone: 'success' as const }
  return { label: 'Parcial', tone: 'warning' as const }
}

function SituacaoBadge({ peca }: { peca: CatalogoPeca }) { const { label, tone } = situacaoDa(peca); return <Badge tone={tone}>{label}</Badge> }

function PieceCard({ peca }: { peca: CatalogoPeca }) {
  const montado = Number(peca.quantidade_montada); const previsto = Number(peca.quantidade_prevista); const percentual = previsto ? (montado / previsto) * 100 : 0
  return <article className="rounded-lg border border-line bg-field p-4">
    <div className="flex items-center justify-between gap-3"><strong className="font-medium text-ink">{peca.codigo}</strong><SituacaoBadge peca={peca} /></div>
    <p className="mt-1 text-sm text-ink-muted">{nomeLocalizacao(peca.obra_localizacoes)} · {peca.tipo}</p>
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(percentual)} aria-valuemin={0} aria-valuemax={100} aria-label={`Montagem de ${peca.codigo}`}><div className="h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, percentual)}%` }} /></div>
    <p className="mt-2 text-xs text-ink-muted">Prev.: {previsto} · Mont.: {montado} · Restante: {peca.quantidade_pendente} · {percentual.toFixed(0)}%</p>
    <p className="mt-0.5 text-xs text-ink-subtle">{Number(peca.volume_unitario_m3).toLocaleString('pt-BR')} m³/un · {(montado * Number(peca.volume_unitario_m3)).toLocaleString('pt-BR')} m³ montados</p>
  </article>
}
