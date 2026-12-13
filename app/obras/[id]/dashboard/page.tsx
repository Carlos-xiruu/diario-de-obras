'use client'

import { useEffect, useEffectEvent, useState } from 'react'
import { useParams } from 'next/navigation'
import { Alert, ButtonLink, Field, LoadingState, Page, PageHeader, StatCard, inputClass } from '@/app/components/ui'
import { ChartCard, SimpleBarChart, SimpleLineChart } from '@/app/components/charts'
import { IconBoxes, IconFileText, IconPlus } from '@/app/components/icons'
import { carregarMetricasObra } from '@/lib/services/dashboard'

const inPeriod = (date: string | null, inicio: string, fim: string) => Boolean(date) && (!inicio || date! >= inicio) && (!fim || date! <= fim)

export default function DashboardObraPage() {
  const [dados, setDados] = useState<Awaited<ReturnType<typeof carregarMetricasObra>> | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [inicio, setInicio] = useState('')
  const [fim, setFim] = useState('')
  const [pavimento, setPavimento] = useState('')
  const [tipo, setTipo] = useState('')
  const { id } = useParams<{ id: string }>()
  const carregar = useEffectEvent(async () => { try { setErro(null); setDados(await carregarMetricasObra(id)) } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível carregar os indicadores.') } })

  useEffect(() => { if (!id) return; const timer = window.setTimeout(() => void carregar(), 0); const onFocus = () => void carregar(); window.addEventListener('focus', onFocus); return () => { window.clearTimeout(timer); window.removeEventListener('focus', onFocus) } }, [id])
  if (erro) return <Page><Alert tone="error">{erro}</Alert></Page>
  if (!dados) return <LoadingState label="Carregando indicadores da obra..." />

  const montagens = dados.montagens.filter((item) => inPeriod(item.data, inicio, fim) && (!pavimento || item.pavimento === pavimento) && (!tipo || item.tipo === tipo))
  const diarioIds = new Set(montagens.map((item) => item.diarioId))
  const diarios = dados.diarios.filter((diario) => inPeriod(diario.data_registro, inicio, fim) && (!pavimento && !tipo || diario.montagem_status !== 'confirmado' || diarioIds.has(diario.id)))
  const porDia = new Map<string, number>()
  for (const diario of diarios) {
    if (!diario.data_registro) continue
    const volume = diario.montagem_status === 'legado' && !pavimento && !tipo ? Number(diario.m3_montado) : diario.montagem_status === 'confirmado' ? montagens.filter((item) => item.diarioId === diario.id).reduce((total, item) => total + item.volume, 0) : 0
    porDia.set(diario.data_registro, (porDia.get(diario.data_registro) ?? 0) + volume)
  }
  const evolucao = [...porDia].map(([data, volume]) => ({ data, volume })).sort((a, b) => a.data.localeCompare(b.data)).reduce<{ data: string; volume: number; acumulado: number }[]>((items, item) => [...items, { ...item, acumulado: (items.at(-1)?.acumulado ?? 0) + item.volume }], [])
  const agrupar = (key: 'pavimento' | 'tipo') => [...montagens.reduce((map, item) => map.set(item[key], (map.get(item[key]) ?? 0) + item.volume), new Map<string, number>())].map(([nome, volume]) => ({ nome, volume }))
  const volume = evolucao.reduce((total, item) => total + item.volume, 0)
  const pecas = montagens.reduce((total, item) => total + item.quantidade, 0)
  const pavimentos = [...new Set(dados.montagens.map((item) => item.pavimento))].sort()
  const tipos = [...new Set(dados.montagens.map((item) => item.tipo))].sort()

  const numero = (valor: number, digitos = 2) => valor.toLocaleString('pt-BR', { maximumFractionDigits: digitos })
  const indicadores: [string, string][] = [
    ['Peças no filtro', numero(pecas, 0)],
    ['Volume no filtro', `${numero(volume)} m³`],
    ['Diários', numero(diarios.length, 0)],
    ['Saldo atual', `${numero(dados.pendentes, 0)} peças`],
    ['Previstas', numero(dados.previstas, 0)],
    ['Montadas', numero(dados.montadas, 0)],
    ['Munck', `${numero(dados.horas.munck)} h`],
    ['Guindaste', `${numero(dados.horas.guindaste)} h`],
  ]
  const dataCurta = (data: string) => data.split('-').reverse().slice(0, 2).join('/')
  const evolucaoFormatada = evolucao.map((item) => ({ ...item, rotulo: dataCurta(item.data) }))

  return <Page width="xl">
    <PageHeader
      back={{ href: '/', label: 'Obras' }}
      eyebrow="Dashboard da obra"
      title={dados.obra.nome_obra}
      description={dados.obra.cidade}
      actions={<>
        <ButtonLink href={`/obras/${id}/pecas`} variant="secondary"><IconBoxes size={16} />Peças</ButtonLink>
        <ButtonLink href={`/obras/${id}/relatorios`} variant="secondary"><IconFileText size={16} />Relatórios</ButtonLink>
        <ButtonLink href={`/diario?obraId=${id}&obra=${encodeURIComponent(dados.obra.nome_obra)}&cidade=${encodeURIComponent(dados.obra.cidade)}`}><IconPlus size={17} />Novo diário</ButtonLink>
      </>}
    />
    <section className="rounded-xl border border-line bg-surface p-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="De"><input type="date" value={inicio} onChange={(event) => setInicio(event.target.value)} className={inputClass} /></Field>
        <Field label="Até"><input type="date" value={fim} onChange={(event) => setFim(event.target.value)} className={inputClass} /></Field>
        <SelectFilter label="Pavimento" value={pavimento} onChange={setPavimento} values={pavimentos} />
        <SelectFilter label="Tipo" value={tipo} onChange={setTipo} values={tipos} />
      </div>
      <p className="mt-3 text-xs text-ink-subtle">Volumes legados entram apenas no filtro de período, pois não têm pavimento nem tipo estruturado.</p>
    </section>
    <section className="grid grid-cols-2 gap-3 md:grid-cols-4">{indicadores.map(([label, value]) => <StatCard key={label} label={label} value={value} />)}</section>
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard title="Evolução acumulada" description="Volume montado acumulado, em m³"><SimpleLineChart data={evolucaoFormatada} xKey="rotulo" series={[{ dataKey: 'acumulado', name: 'Acumulado' }]} unit="m³" /></ChartCard>
      <ChartCard title="Produção por dia" description="Volume montado no dia, em m³"><SimpleBarChart data={evolucaoFormatada} xKey="rotulo" serie={{ dataKey: 'volume', name: 'Volume' }} unit="m³" /></ChartCard>
      <ChartCard title="Volume por pavimento" description="Em m³"><SimpleBarChart data={agrupar('pavimento')} xKey="nome" serie={{ dataKey: 'volume', name: 'Volume' }} unit="m³" /></ChartCard>
      <ChartCard title="Volume por tipo" description="Em m³"><SimpleBarChart data={agrupar('tipo')} xKey="nome" serie={{ dataKey: 'volume', name: 'Volume' }} unit="m³" /></ChartCard>
    </div>
  </Page>
}

function SelectFilter({ label, value, onChange, values }: { label: string; value: string; onChange: (value: string) => void; values: string[] }) {
  return <Field label={label}><select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass}><option value="">Todos</option>{values.map((item) => <option key={item} value={item}>{item}</option>)}</select></Field>
}
