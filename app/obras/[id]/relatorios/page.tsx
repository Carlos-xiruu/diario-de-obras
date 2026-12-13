'use client'

import { useParams } from 'next/navigation'
import { useState } from 'react'
import { Alert, Button, Card, CardTitle, Field, Page, PageHeader, inputClass } from '@/app/components/ui'
import { IconDownload } from '@/app/components/icons'
import { BotaoPdf } from '@/app/components/BotaoPdf'

export default function RelatoriosObraPage() {
  const { id } = useParams<{ id: string }>(); const [inicio, setInicio] = useState(''); const [fim, setFim] = useState(''); const invalido = Boolean(inicio && fim && inicio > fim)
  const query = new URLSearchParams(); if (inicio) query.set('inicio', inicio); if (fim) query.set('fim', fim)
  return <Page width="sm">
    <PageHeader back={{ href: `/obras/${id}/dashboard`, label: 'Dashboard da obra' }} eyebrow="Relatórios" title="Consolidado da obra" description="Gere o PDF com o resumo de produção do período." />
    <Card>
      <CardTitle description="Deixe os dois campos em branco para incluir todo o histórico.">Período</CardTitle>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Data inicial"><input type="date" value={inicio} onChange={(event) => setInicio(event.target.value)} className={inputClass} /></Field>
        <Field label="Data final"><input type="date" value={fim} onChange={(event) => setFim(event.target.value)} className={inputClass} /></Field>
      </div>
      {invalido && <div className="mt-4"><Alert tone="error">A data inicial deve ser anterior ou igual à final.</Alert></div>}
      {invalido
        ? <Button disabled block size="lg" className="mt-6"><IconDownload size={18} />Baixar PDF consolidado</Button>
        : <BotaoPdf url={`/api/obras/${id}/relatorios/consolidado?${query}`} nomePadrao="relatorio-obra.pdf" block size="lg" className="mt-6">Baixar PDF consolidado</BotaoPdf>}
    </Card>
  </Page>
}
