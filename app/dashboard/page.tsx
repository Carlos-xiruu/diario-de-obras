"use client";

import { useEffect, useState } from 'react';
import { getErrorMessage } from '@/lib/errors';
import { carregarMetricasDashboard, type DashboardMetricas } from '@/lib/services/dashboard';
import { Alert, EmptyState, LoadingState, Page, PageHeader, StatCard } from '../components/ui';
import { ChartCard, GroupedBarChart, SimpleBarChart } from '../components/charts';
import { IconChart } from '../components/icons';

interface ResumoObra {
  [key: string]: string | number
  obra: string
  m3_total: number
  horas_munck: number
  horas_guindaste: number
}

const numero = (valor: number | undefined, digitos = 2) => (valor ?? 0).toLocaleString('pt-BR', { maximumFractionDigits: digitos });

export default function Dashboard() {
  const [dadosGrafico, setDadosGrafico] = useState<ResumoObra[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [metricas, setMetricas] = useState<DashboardMetricas | null>(null);

  useEffect(() => {
    async function buscarDados() {
      try {
        const resumo = await carregarMetricasDashboard();
        setMetricas(resumo);
        setDadosGrafico(resumo.porObra.map((item) => ({ obra: item.obra, m3_total: item.volume, horas_munck: item.munck, horas_guindaste: item.guindaste })));
      } catch (error) {
        console.error("Erro ao buscar dados:", error);
        setErro(getErrorMessage(error, 'Não foi possível carregar os indicadores.'));
      } finally {
        setCarregando(false);
      }
    }

    buscarDados();
  }, []);

  if (carregando) {
    return <LoadingState label="Calculando indicadores..." />;
  }

  const execucao = metricas?.previstas ? (metricas.montadas / metricas.previstas) * 100 : 0;
  const indicadores: [string, string][] = [
    ['Obras', numero(metricas?.obras, 0)],
    ['Peças montadas', `${numero(metricas?.montadas, 0)} / ${numero(metricas?.previstas, 0)}`],
    ['Volume montado', `${numero(metricas?.volumeMontado)} m³`],
    ['Saldo', `${numero(metricas?.pendentes, 0)} peças`],
    ['Munck', `${numero(metricas?.munck)} h`],
    ['Guindaste', `${numero(metricas?.guindaste)} h`],
    ['Horas trabalhadas', `${numero(metricas?.horas)} h`],
    ['Execução', `${execucao.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`],
  ];

  return (
    <Page width="xl">
      <PageHeader eyebrow="Visão geral" title="Dashboard de gestão" description="Produtividade consolidada de todas as obras." />

      {erro ? (
        <Alert tone="error">{erro}</Alert>
      ) : dadosGrafico.length === 0 ? (
        <EmptyState icon={<IconChart size={28} />} title="Ainda não há dados suficientes" description="Os gráficos aparecem assim que houver diários registrados." />
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {indicadores.map(([label, value]) => <StatCard key={label} label={label} value={value} />)}
          </section>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard title="Volume montado por obra" description="Em m³">
              <SimpleBarChart data={dadosGrafico} xKey="obra" serie={{ dataKey: 'm3_total', name: 'Volume montado' }} unit="m³" />
            </ChartCard>
            <ChartCard title="Horas de equipamento por obra" description="Munck e guindaste, em horas">
              <GroupedBarChart data={dadosGrafico} xKey="obra" series={[{ dataKey: 'horas_munck', name: 'Munck' }, { dataKey: 'horas_guindaste', name: 'Guindaste' }]} unit="h" />
            </ChartCard>
          </div>
        </>
      )}
    </Page>
  );
}
