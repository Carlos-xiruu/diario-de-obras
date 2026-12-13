"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { buildDiarioPayload } from '@/lib/diario-payload';
import { getErrorMessage } from '@/lib/errors';
import { atualizarDiario, buscarDiario } from '@/lib/services/diarios';
import { aplicarMontagemDiario, listarItensMontagemDiario, type MontagemSelecionada } from '@/lib/services/montagem';
import { MontagemPecas } from '@/app/components/MontagemPecas';
import { ConfirmDialog } from '@/app/components/ConfirmDialog';
import { Alert, Button, Card, CardTitle, Field, LoadingState, Page, PageHeader, StatusBadge, inputClass } from '@/app/components/ui';
import { IconCheck, IconPlus, IconSave, IconX } from '@/app/components/icons';
import type { Diario } from '@/lib/types';


export default function EditarDiario() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  
  // Estados do formulário
  const [obra, setObra] = useState("");
  const [obraId, setObraId] = useState<string | null>(null);
  const [cidade, setCidade] = useState("");
  const [dataRegistro, setDataRegistro] = useState("");
  const [clima, setClima] = useState("");
  const [encunhamento, setEncunhamento] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [equipe, setEquipe] = useState<string[]>([]);
  const [nomeAtual, setNomeAtual] = useState("");
  const [horasTrabalhadas, setHorasTrabalhadas] = useState("");
  const [eixosMontados, setEixosMontados] = useState("");
  const [munkHrs, setMunkHrs] = useState("");
  const [guindasteHrs, setGuindasteHrs] = useState("");
  const [m3Montado, setM3Montado] = useState("");
  const [qtdBisnagasPu, setQtdBisnagasPu] = useState("");
  const [diario, setDiario] = useState<Diario | null>(null);
  const [pecasMontadas, setPecasMontadas] = useState<MontagemSelecionada[]>([]);
  const [pecasReservadas, setPecasReservadas] = useState<MontagemSelecionada[]>([]);
  const [temItensSalvos, setTemItensSalvos] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [cancelamentoAberto, setCancelamentoAberto] = useState(false);
  const [motivoCancelamento, setMotivoCancelamento] = useState('');

  // Carregar os dados antigos do banco ao abrir a tela
  useEffect(() => {
    if (!id) return;

    async function carregarDados() {
      try {
          const data = await buscarDiario(id);
          setDiario(data);

        if (data) {
          setObraId(data.obra_id);
          setObra(data.obra || "");
          setCidade(data.cidade || "");
          setDataRegistro(data.data_registro || "");
          setClima(data.clima || "");
          setEncunhamento(data.encunhamento_pilares ? "sim" : "nao");
          setObservacoes(data.observacoes || "");
          setEquipe(data.equipe ? data.equipe.split(", ").filter(Boolean) : []);
          setHorasTrabalhadas(String(data.horas_trabalhadas || ""));
          setEixosMontados(data.eixos_montados || "");
          setMunkHrs(String(data.munk_hrs || ""));
          setGuindasteHrs(String(data.guindaste_hrs || ""));
          setM3Montado(String(data.m3_montado || ""));
            setQtdBisnagasPu(String(data.qtd_bisnagas_pu || ""));
            const itens = await listarItensMontagemDiario(id);
            const selecionadas = itens.map((item) => ({ obra_peca_id: item.obra_peca_id, quantidade: item.quantidade }));
            setPecasMontadas(selecionadas);
            setTemItensSalvos(selecionadas.length > 0);
            setPecasReservadas(data.montagem_status === 'confirmado' ? itens.filter((item) => item.aplicado).map((item) => ({ obra_peca_id: item.obra_peca_id, quantidade: item.quantidade })) : []);
        }
      } catch (error) {
        alert(`Erro ao carregar dados do diário: ${getErrorMessage(error, 'Tente novamente.')}`);
      } finally {
        setCarregando(false);
      }
    }

    carregarDados();
  }, [id]);

  const adicionarMontador = () => {
    if (nomeAtual.trim() !== "") {
      setEquipe([...equipe, nomeAtual.trim()]);
      setNomeAtual("");
    }
  };

  const removerMontador = (index: number) => {
    setEquipe(equipe.filter((_, i) => i !== index));
  };

  const salvarAlteracoes = async (e: React.FormEvent, acao?: 'rascunho' | 'confirmar' | 'editar') => {
    e.preventDefault();
    setEnviando(true);

    const payload = buildDiarioPayload({
      obraId, obra, cidade, dataRegistro, clima, equipe, horasTrabalhadas, eixosMontados,
      munkHrs, guindasteHrs, m3Montado, qtdBisnagasPu, encunhamento, observacoes,
    });

    try {
      await atualizarDiario(id, payload);
      const proximaAcao = acao ?? (diario?.montagem_status === 'confirmado' ? 'editar' : 'rascunho');
      if (pecasMontadas.length > 0 || temItensSalvos || proximaAcao === 'editar') await aplicarMontagemDiario(id, pecasMontadas, proximaAcao, crypto.randomUUID());

      setMensagem(proximaAcao === 'editar' ? 'Alterações confirmadas e saldo recalculado.' : 'Rascunho salvo no servidor.');
      setDiario((current) => current ? { ...current, montagem_status: proximaAcao === 'confirmar' || proximaAcao === 'editar' ? 'confirmado' : current.montagem_status } : current);
      router.push(`/visualizar/${id}`); // Volta para a tela do PDF atualizada
      router.refresh();
    } catch (error) {
      alert(`Erro ao atualizar: ${getErrorMessage(error, 'Tente novamente.')}`);
    } finally {
      setEnviando(false);
    }
  };

  const cancelarDiario = async () => {
    if (diario?.montagem_status !== 'confirmado') return;
    if (!motivoCancelamento.trim()) { setMensagem('Informe o motivo do cancelamento.'); return; }
    setEnviando(true);
    try {
      await aplicarMontagemDiario(id, [], 'cancelar', crypto.randomUUID(), motivoCancelamento);
      setDiario({ ...diario, montagem_status: 'cancelado', volume_estruturado_m3: 0 });
      setMensagem('Diário cancelado. O saldo foi devolvido e a auditoria foi preservada.');
      setCancelamentoAberto(false);
    } catch (error) { setMensagem(`Não foi possível cancelar: ${getErrorMessage(error, 'Tente novamente.')}`); } finally { setEnviando(false); }
  };

  if (carregando) {
    return <LoadingState label="Carregando dados do diário..." />;
  }

  const status = diario?.montagem_status ?? 'rascunho';

  return (
    <Page width="md">
      <PageHeader
        back={{ href: `/visualizar/${id}`, label: 'Voltar ao relatório' }}
        eyebrow="Editar diário"
        title={obra || 'Diário de obra'}
        description={<span className="flex items-center gap-2">Estado atual: <StatusBadge status={status} />{status === 'legado' && <span>Volume manual histórico preservado.</span>}</span>}
      />

      {mensagem && <Alert tone="info" onClose={() => setMensagem(null)}>{mensagem}</Alert>}

      <form onSubmit={salvarAlteracoes} className="space-y-6">
        <Card>
          <CardTitle step={1}>Identificação</CardTitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Obra / cliente" className="md:col-span-2">
              <input required type="text" value={obra} onChange={(e) => setObra(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Cidade">
              <input required type="text" value={cidade} onChange={(e) => setCidade(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Data do registro">
              <input required type="date" value={dataRegistro} onChange={(e) => setDataRegistro(e.target.value)} className={inputClass} />
            </Field>
          </div>
        </Card>

        {diario?.montagem_status !== 'legado' && diario?.montagem_status !== 'cancelado' && <MontagemPecas obraId={obraId} value={pecasMontadas} onChange={setPecasMontadas} reservados={pecasReservadas} />}

        <Card>
          <CardTitle step={2}>Produção e maquinário</CardTitle>
          <div className="mb-5">
            <span className="mb-1.5 block text-sm font-medium text-ink-muted">Equipe presente</span>
            <div className="flex gap-2">
              <input type="text" aria-label="Nome do montador" value={nomeAtual} onChange={(e) => setNomeAtual(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionarMontador(); } }} placeholder="Adicionar montador..." className={inputClass} />
              <Button variant="secondary" onClick={adicionarMontador} aria-label="Adicionar montador" className="shrink-0"><IconPlus size={17} /><span className="hidden sm:inline">Adicionar</span></Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {equipe.map((nome, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface-2 py-0.5 pl-2.5 pr-0.5 text-sm text-ink">
                  {nome}
                  <button type="button" onClick={() => removerMontador(i)} aria-label={`Remover ${nome}`} className="flex h-7 w-7 items-center justify-center rounded text-ink-subtle hover:bg-red-500/15 hover:text-red-300"><IconX size={14} /></button>
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Horas trabalhadas">
              <input type="text" inputMode="decimal" value={horasTrabalhadas} onChange={(e) => setHorasTrabalhadas(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Eixos montados">
              <input type="text" value={eixosMontados} onChange={(e) => setEixosMontados(e.target.value)} className={inputClass} />
            </Field>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            <Field label="Munck (h)">
              <input type="text" inputMode="decimal" value={munkHrs} onChange={(e) => setMunkHrs(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Guindaste (h)">
              <input type="text" inputMode="decimal" value={guindasteHrs} onChange={(e) => setGuindasteHrs(e.target.value)} className={inputClass} />
            </Field>
            <Field label="M³ montado">
              <input type="text" inputMode="decimal" value={m3Montado} onChange={(e) => setM3Montado(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Bisnagas PU">
              <input type="text" inputMode="numeric" value={qtdBisnagasPu} onChange={(e) => setQtdBisnagasPu(e.target.value)} className={inputClass} />
            </Field>
          </div>
        </Card>

        <Card>
          <CardTitle step={3}>Observações</CardTitle>
          <textarea rows={4} aria-label="Observações" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} className={`${inputClass} resize-y`} />
        </Card>

        <Card className="space-y-3">
          <Button type="submit" size="lg" block loading={enviando} disabled={diario?.montagem_status === 'cancelado'}><IconSave size={18} />{enviando ? "Salvando alterações..." : diario?.montagem_status === 'confirmado' ? "Salvar edição confirmada" : "Salvar rascunho"}</Button>
          {diario?.montagem_status === 'rascunho' && pecasMontadas.length > 0 && <Button variant="success" size="lg" block onClick={(event) => void salvarAlteracoes(event as unknown as React.FormEvent, 'confirmar')} disabled={enviando}><IconCheck size={18} />Confirmar diário e debitar peças</Button>}
          {diario?.montagem_status === 'confirmado' && <Button variant="danger-outline" block onClick={() => setCancelamentoAberto(true)} disabled={enviando}>Cancelar diário e devolver saldo</Button>}
          <Button variant="ghost" block onClick={() => router.back()}>Descartar alterações</Button>
        </Card>
      </form>
      <ConfirmDialog open={cancelamentoAberto} title="Cancelar diário" description="O saldo de todas as peças deste diário será devolvido. O cancelamento não pode ser desfeito." confirmLabel="Cancelar e devolver saldo" busy={enviando} danger onCancel={() => setCancelamentoAberto(false)} onConfirm={() => void cancelarDiario()}>
        <Field label="Motivo do cancelamento" className="mt-4">
          <textarea autoFocus value={motivoCancelamento} onChange={(event) => setMotivoCancelamento(event.target.value)} rows={3} className={inputClass} />
        </Field>
      </ConfirmDialog>
    </Page>
  );
}
