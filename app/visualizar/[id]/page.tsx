"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getErrorMessage } from '@/lib/errors';
import { buscarDiario } from '@/lib/services/diarios';
import { listarItensMontagemDiario } from '@/lib/services/montagem';
import type { Diario } from '@/lib/types';
import { Alert, Button, ButtonLink, Card, LoadingState, Page, PageHeader, StatusBadge, rowClass, tableClass, theadClass } from '@/app/components/ui';
import { IconPencil } from '@/app/components/icons';
import { BotaoPdf } from '@/app/components/BotaoPdf';

export default function VisualizarDiario() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [item, setItem] = useState<Diario | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [itens, setItens] = useState<Awaited<ReturnType<typeof listarItensMontagemDiario>>>([]);

  useEffect(() => {
    if (!id) return;

    async function carregarDiario() {
      try {
        const [diario, itensMontagem] = await Promise.all([buscarDiario(id), listarItensMontagemDiario(id)]);
        setItem(diario);
        setItens(itensMontagem);
      } catch (error) {
        setErro(getErrorMessage(error, 'Não foi possível carregar o diário.'));
      } finally {
        setCarregando(false);
      }
    }

    carregarDiario();
  }, [id]);

  if (carregando) {
    return <LoadingState label="Carregando relatório..." />;
  }

  if (erro || !item) {
    return (
      <Page width="md">
        <Alert tone="error"><p className="font-medium">Erro ao carregar diário</p><p className="mt-1">{erro || "Diário não encontrado no banco de dados."}</p></Alert>
        <Button variant="secondary" onClick={() => router.back()}>Voltar</Button>
      </Page>
    );
  }

  const numero = (valor: number | string | null | undefined) => Number(valor ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const dados: [string, React.ReactNode][] = [
    ['Horas munck', `${numero(item.munk_hrs)} h`],
    ['Horas guindaste', `${numero(item.guindaste_hrs)} h`],
    ['Horas trabalhadas', `${numero(item.horas_trabalhadas)} h`],
    ['M³ manual', `${numero(item.m3_montado)} m³`],
    ['M³ estruturado', `${numero(item.volume_estruturado_m3)} m³`],
    ['Bisnagas PU', item.qtd_bisnagas_pu ?? 0],
    ['Eixos montados', item.eixos_montados || '-'],
    ['Encunhamento dos pilares', item.encunhamento_pilares ? 'Sim' : 'Não'],
  ];

  return (
    <Page width="md" className="print:bg-white print:text-black">
      <PageHeader
        back={{ href: '/historico', label: 'Histórico' }}
        eyebrow="Relatório do diário"
        title={item.obra || 'Sem nome'}
        actions={<>
          <ButtonLink href={`/editar/${id}`} variant="secondary"><IconPencil size={16} />Editar</ButtonLink>
          <BotaoPdf url={`/api/relatorios/diarios/${id}`} nomePadrao="diario.pdf">Baixar PDF</BotaoPdf>
        </>}
      />
      <h1 className="hidden border-b-2 border-black pb-3 text-2xl font-bold uppercase print:block">Diário de Obra - {item.obra || 'Sem nome'}</h1>

      <Card className="print:border-0 print:bg-transparent print:p-0 print:shadow-none">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink print:text-black">Identificação e equipe</h2>
          <StatusBadge status={item.montagem_status} />
        </div>
        <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
          <Dado label="Data" value={item.data_registro ? item.data_registro.split('-').reverse().join('/') : '-'} />
          <Dado label="Cidade" value={item.cidade || '-'} />
          <Dado label="Clima" value={item.clima || '-'} />
          <Dado label="Equipe" value={item.equipe || '-'} />
        </dl>
      </Card>

      <Card className="print:border-0 print:bg-transparent print:p-0 print:shadow-none">
        <h2 className="mb-5 text-base font-semibold text-ink print:text-black">Horas e produção</h2>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm md:grid-cols-4">
          {dados.map(([label, value]) => <Dado key={label} label={label} value={value} />)}
        </dl>
      </Card>

      {itens.length > 0 && (
        <Card className="print:border-0 print:bg-transparent print:p-0 print:shadow-none">
          <h2 className="mb-4 text-base font-semibold text-ink print:text-black">Peças montadas no dia</h2>
          <div className="-mx-5 overflow-x-auto print:mx-0">
            <table className={tableClass}>
              <thead className={theadClass}><tr><th>Pavimento</th><th>Código</th><th>Tipo</th><th className="text-right">Qtd.</th><th className="text-right">Vol. unit.</th><th className="text-right">Total</th></tr></thead>
              <tbody>{itens.map((peca) => <tr key={peca.obra_peca_id} className={rowClass}><td>{peca.localizacao_snapshot}</td><td className="font-medium text-ink print:text-black">{peca.codigo_snapshot}</td><td>{peca.tipo_snapshot}</td><td className="text-right tabular-nums">{peca.quantidade}</td><td className="text-right tabular-nums">{Number(peca.volume_unitario_m3_snapshot).toLocaleString('pt-BR')} m³</td><td className="text-right tabular-nums">{Number(peca.volume_total_m3).toLocaleString('pt-BR')} m³</td></tr>)}</tbody>
              <tfoot><tr className="border-t border-line-strong font-semibold text-ink print:text-black [&_td]:px-3 [&_td]:py-2.5"><td colSpan={3}>Total</td><td className="text-right tabular-nums">{itens.reduce((total, peca) => total + peca.quantidade, 0)}</td><td /><td className="text-right tabular-nums">{itens.reduce((total, peca) => total + Number(peca.volume_total_m3), 0).toLocaleString('pt-BR')} m³</td></tr></tfoot>
            </table>
          </div>
          {item.montagem_status === 'cancelado' && <p className="mt-3 text-sm text-red-300 print:text-red-700">Montagem cancelada: os itens são exibidos como histórico e o saldo foi devolvido.</p>}
        </Card>
      )}

      <Card className="print:border-0 print:bg-transparent print:p-0 print:shadow-none">
        <h2 className="mb-3 text-base font-semibold text-ink print:text-black">Observações</h2>
        <p className="whitespace-pre-line text-sm leading-6 text-ink-muted print:text-black">{item.observacoes || "Sem observações."}</p>
      </Card>
    </Page>
  );
}

function Dado({ label, value }: { label: string; value: React.ReactNode }) {
  return <div><dt className="text-xs text-ink-subtle print:text-gray-500">{label}</dt><dd className="mt-0.5 font-medium text-ink print:text-black">{value}</dd></div>;
}
