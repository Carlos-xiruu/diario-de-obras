"use client";

import { useState, useEffect } from "react";
import imageCompression from 'browser-image-compression';
import { buildDiarioPayload } from '@/lib/diario-payload';
import { atualizarDiario, criarDiario } from '@/lib/services/diarios';
import { estaNaFila, removerDaFila, salvarNaFila } from '@/lib/fila-offline';
import { aplicarMontagemDiario, type MontagemSelecionada } from '@/lib/services/montagem';
import { MontagemPecas } from '@/app/components/MontagemPecas';
import { BotaoPdf } from '@/app/components/BotaoPdf';
import { ConfirmDialog } from '@/app/components/ConfirmDialog';
import { Alert, Button, Card, CardTitle, Field, Page, PageHeader, inputClass } from '@/app/components/ui';
import { IconCamera, IconCheck, IconCloud, IconCloudRain, IconDownload, IconInfo, IconPlus, IconSave, IconShare, IconSpinner, IconSun, IconUsers, IconX } from '@/app/components/icons';


export default function NovoDiario() {
  const [enviando, setEnviando] = useState(false);
  const [clima, setClima] = useState("");
  const [encunhamento, setEncunhamento] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [fotos, setFotos] = useState<string[]>([]);
  const [comprimindo, setComprimindo] = useState(false);
  const [equipe, setEquipe] = useState<string[]>([]);
  const [nomeAtual, setNomeAtual] = useState("");
  const [obraId, setObraId] = useState<string | null>(null);
  const [obra, setObra] = useState("");
  const [cidade, setCidade] = useState("");
  const [idSalvo, setIdSalvo] = useState<string | null>(null);

  const [dataRegistro, setDataRegistro] = useState(new Date().toISOString().split('T')[0]);
  const [horasTrabalhadas, setHorasTrabalhadas] = useState("");
  const [eixosMontados, setEixosMontados] = useState("");
  const [munkHrs, setMunkHrs] = useState("");
  const [guindasteHrs, setGuindasteHrs] = useState("");
  const [m3Montado, setM3Montado] = useState("");
  const [qtdBisnagasPu, setQtdBisnagasPu] = useState("");
  const [totalAcumuladoM3, setTotalAcumuladoM3] = useState("");
  const [qtdTotalPu, setQtdTotalPu] = useState("");
  const [pecasMontadas, setPecasMontadas] = useState<MontagemSelecionada[]>([]);
  const [pecasReservadas, setPecasReservadas] = useState<MontagemSelecionada[]>([]);
  const [temItensSalvos, setTemItensSalvos] = useState(false);
  const [montagemConfirmada, setMontagemConfirmada] = useState(false);
  const [online, setOnline] = useState(true);
  const [confirmacaoAberta, setConfirmacaoAberta] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const [idFila, setIdFila] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      setObraId(params.get("obraId"));
      if (params.get("obra")) setObra(params.get("obra") || "");
      if (params.get("cidade")) setCidade(params.get("cidade") || "");
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const atualizarConexao = () => setOnline(navigator.onLine);
    atualizarConexao();
    window.addEventListener('online', atualizarConexao);
    window.addEventListener('offline', atualizarConexao);
    return () => {
      window.removeEventListener('online', atualizarConexao);
      window.removeEventListener('offline', atualizarConexao);
    };
  }, []);

  const adicionarMontador = () => {
    if (nomeAtual.trim() !== "") {
      setEquipe([...equipe, nomeAtual.trim()]);
      setNomeAtual("");
    }
  };

  const removerMontador = (index: number) => {
    setEquipe(equipe.filter((_, i) => i !== index));
  };

  const processarFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setComprimindo(true);
    try {
      const options = { maxSizeMB: 0.2, maxWidthOrHeight: 1280, useWebWorker: true };
      const novasFotosUrls: string[] = [];

      for (const file of files) {
        const compressedFile = await imageCompression(file, options);
        novasFotosUrls.push(URL.createObjectURL(compressedFile));
      }

      setFotos((prev) => [...prev, ...novasFotosUrls]);
    } catch {
      alert("Erro ao processar as imagens.");
    } finally {
      setComprimindo(false);
    }
  };

  const removerFoto = (index: number) => {
    setFotos((prev) => prev.filter((_, i) => i !== index));
  };

  const exportarPDF = () => {
    if (navigator.onLine) {
      setMensagem('Salve o diário primeiro: o PDF é gerado a partir do registro salvo no servidor.');
      return;
    }
    window.print();
  };

  const compartilharDiario = async () => {
    if (navigator.share) {
      try {
        const urlCompartilhar = idSalvo
          ? `${window.location.origin}/visualizar/${idSalvo}`
          : window.location.href;

        await navigator.share({
          title: `Diário de Obras - ${obra || 'Montagem'}`,
          text: idSalvo ? 'Segue o link do diário preenchido.' : 'Acompanhe nosso diário de obras.',
          url: urlCompartilhar,
        });
      } catch (error) {
        console.log('Compartilhamento cancelado', error);
      }
    } else {
      alert("Seu navegador não suporta o botão de compartilhar nativo. Use o Exportar PDF.");
    }
  };

  const salvarDiario = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);

    const payload = buildDiarioPayload({
      obraId, obra, cidade, dataRegistro, clima, equipe, horasTrabalhadas, eixosMontados,
      munkHrs, guindasteHrs, m3Montado, qtdBisnagasPu, encunhamento, observacoes,
    });

    if (!navigator.onLine) {
      if (idSalvo || (idFila && !estaNaFila(idFila))) {
        alert("Você está sem conexão. Este diário já está no servidor: aguarde a conexão para salvar as alterações.");
        setEnviando(false);
        return;
      }
      if (!payload.obra_id) {
        alert("Selecione uma obra cadastrada antes de salvar o diário.");
        setEnviando(false);
        return;
      }
      const item = salvarNaFila(payload, pecasMontadas, idFila ?? undefined);
      setIdFila(item.id);
      alert(pecasMontadas.length > 0
        ? "Você está sem conexão. O diário e as peças foram guardados no celular e serão enviados automaticamente quando a internet voltar. As peças chegam como rascunho: depois confirme o diário para debitar o saldo."
        : "Você está sem conexão. O diário foi guardado no celular e será enviado automaticamente quando a internet voltar.");
      setEnviando(false);
      return;
    }

    try {
      let diarioId = idSalvo;
      let possuiItensNoServidor = temItensSalvos;
      if (!diarioId && idFila) {
        if (estaNaFila(idFila)) {
          try {
            await criarDiario(payload, idFila);
          } catch (error) {
            if ((error as { code?: string }).code !== '23505') throw error;
            await atualizarDiario(idFila, payload);
          }
          removerDaFila(idFila);
        } else {
          await atualizarDiario(idFila, payload);
        }
        diarioId = idFila;
        possuiItensNoServidor = true;
      } else if (diarioId) {
        await atualizarDiario(diarioId, payload);
      } else {
        diarioId = (await criarDiario(payload)).id;
      }
      setIdFila(null);
      const acao = montagemConfirmada ? 'editar' : 'rascunho';
      if (pecasMontadas.length > 0 || possuiItensNoServidor || montagemConfirmada) await aplicarMontagemDiario(diarioId, pecasMontadas, acao, crypto.randomUUID());
      setIdSalvo(diarioId);
      setTemItensSalvos(pecasMontadas.length > 0);
      if (montagemConfirmada) setPecasReservadas(pecasMontadas);

      alert(montagemConfirmada ? "Alterações salvas e saldo de peças recalculado!" : "Diário salvo como rascunho no banco de dados!");
    } catch (error) {
      alert("Erro ao salvar: " + (error as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const confirmarDiario = async () => {
    if (!idSalvo || pecasMontadas.length === 0) return;
    if (!navigator.onLine) { setMensagem('A confirmação exige conexão com o servidor.'); return; }
    setConfirmacaoAberta(true);
  };

  const executarConfirmacao = async () => {
    if (!idSalvo) return;
    setEnviando(true);
    try {
      await aplicarMontagemDiario(idSalvo, pecasMontadas, 'confirmar', crypto.randomUUID());
      setMontagemConfirmada(true);
      setTemItensSalvos(true);
      setPecasReservadas(pecasMontadas);
      setMensagem('Diário confirmado e saldo atualizado no servidor.');
      setConfirmacaoAberta(false);
    } catch (error) {
      setMensagem('A confirmação não foi concluída: ' + (error as Error).message);
    } finally { setEnviando(false); }
  };

  const climas = [
    { id: "Sol", icon: IconSun, label: "Sol" },
    { id: "Nublado", icon: IconCloud, label: "Nublado" },
    { id: "Chuva", icon: IconCloudRain, label: "Chuva" },
  ];

  const opcaoClass = (ativo: boolean) => `flex items-center justify-center gap-2 rounded-lg border px-3 py-3 text-sm font-medium transition-colors ${ativo ? "border-brand-400 bg-brand-500/15 font-semibold text-brand-200 ring-1 ring-inset ring-brand-400" : "border-line-strong bg-field text-ink-muted hover:border-ink-subtle hover:text-ink"}`;

  return (
    <Page width="md" className="print:bg-white print:text-black">
      <PageHeader back={{ href: '/', label: 'Obras' }} eyebrow="Diário de obra" title={obra || 'Novo diário de montagem'} description={cidade ? `${cidade} · registro de montagem` : 'Preencha os dados do dia de montagem.'} />
      <h1 className="hidden text-2xl font-bold uppercase print:block">Diário de Obra - Montagem</h1>


      {mensagem && <Alert tone="info" onClose={() => setMensagem(null)}>{mensagem}</Alert>}

      <form onSubmit={salvarDiario} className="space-y-6 print:space-y-6">
        <Card className="print:border-0 print:bg-transparent print:p-0 print:shadow-none">
          <CardTitle step={1} description="Obra, local e condições do dia.">Identificação</CardTitle>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 print:gap-x-8">
            <Field label="Obra / cliente" className="md:col-span-2">
              <input required type="text" value={obra} onChange={(e) => setObra(e.target.value)} placeholder="Nome do canteiro" className={inputClass} />
            </Field>
            <Field label="Cidade">
              <input required type="text" value={cidade} onChange={(e) => setCidade(e.target.value)} placeholder="Localização" className={inputClass} />
            </Field>
            <Field label="Data do registro">
              <input required type="date" value={dataRegistro} onChange={(e) => setDataRegistro(e.target.value)} className={inputClass} />
            </Field>
          </div>

          <fieldset className="mt-5 print:hidden">
            <legend className="mb-1.5 text-sm font-medium text-ink-muted">Condição climática</legend>
            <div className="grid grid-cols-3 gap-2">
              {climas.map(({ id, icon: Icon, label }) => (
                <button key={id} type="button" aria-pressed={clima === id} onClick={() => setClima(id)} className={opcaoClass(clima === id)}>
                  <Icon size={18} />{label}{clima === id && <IconCheck size={14} className="ml-auto" />}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="mt-4 hidden border-b border-gray-300 pb-2 print:block"><span className="font-semibold text-gray-600">Clima no dia:</span> <span className="ml-2 uppercase text-black">{clima || "Não informado"}</span></p>
        </Card>

        <MontagemPecas key={montagemConfirmada ? 'confirmado' : 'rascunho'} obraId={obraId} value={pecasMontadas} onChange={setPecasMontadas} reservados={pecasReservadas} offline={!online} />

        <Card className="print:border-0 print:bg-transparent print:p-0 print:shadow-none">
          <CardTitle step={2} description="Equipe, horas e equipamentos utilizados.">Produção e maquinário</CardTitle>

          <div className="mb-5">
            <span className="mb-1.5 block text-sm font-medium text-ink-muted print:text-gray-600">Equipe presente</span>
            <div className="flex gap-2 print:hidden">
              <input type="text" aria-label="Nome do montador" value={nomeAtual} onChange={(e) => setNomeAtual(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); adicionarMontador(); } }} placeholder="Digite o nome e pressione Enter" className={inputClass} />
              <Button variant="secondary" onClick={adicionarMontador} aria-label="Adicionar montador" className="shrink-0"><IconPlus size={17} /><span className="hidden sm:inline">Adicionar</span></Button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 print:hidden">
              {equipe.map((nome, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface-2 py-0.5 pl-2.5 pr-0.5 text-sm text-ink">
                  {nome}
                  <button type="button" onClick={() => removerMontador(i)} aria-label={`Remover ${nome}`} className="flex h-7 w-7 items-center justify-center rounded text-ink-subtle hover:bg-red-500/15 hover:text-red-300"><IconX size={14} /></button>
                </span>
              ))}
              {equipe.length === 0 && <span className="flex items-center gap-1.5 text-sm text-ink-subtle"><IconUsers size={15} />Nenhum montador adicionado.</span>}
            </div>
            <div className="mt-1 hidden border-b border-gray-300 pb-2 print:block">
              <span className="text-black">{equipe.length > 0 ? equipe.join(", ") : "Não informado"}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 print:gap-x-8">
            <Field label="Horas trabalhadas">
              <input type="text" inputMode="decimal" value={horasTrabalhadas} onChange={(e) => setHorasTrabalhadas(e.target.value)} placeholder="Ex: 8,5" className={inputClass} />
            </Field>
            <Field label="Eixos montados">
              <input type="text" value={eixosMontados} onChange={(e) => setEixosMontados(e.target.value)} placeholder="Ex: Eixo A ao G" className={inputClass} />
            </Field>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4 print:gap-8">
            <Field label="Munck (h)">
              <input type="text" inputMode="decimal" value={munkHrs} onChange={(e) => setMunkHrs(e.target.value)} placeholder="0,0" className={inputClass} />
            </Field>
            <Field label="Guindaste (h)">
              <input type="text" inputMode="decimal" value={guindasteHrs} onChange={(e) => setGuindasteHrs(e.target.value)} placeholder="0,0" className={inputClass} />
            </Field>
            <Field label="M³ montado no dia">
              <input type="text" inputMode="decimal" value={m3Montado} onChange={(e) => setM3Montado(e.target.value)} placeholder="0,00" className={inputClass} />
            </Field>
            <Field label="Bisnagas PU">
              <input type="text" inputMode="numeric" value={qtdBisnagasPu} onChange={(e) => setQtdBisnagasPu(e.target.value)} placeholder="0" className={inputClass} />
            </Field>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 rounded-lg border border-line bg-field/60 p-4 md:grid-cols-2 print:border-0 print:bg-transparent print:p-0 print:gap-8">
            <Field label="Total acumulado (m³)">
              <input type="text" inputMode="decimal" value={totalAcumuladoM3} onChange={(e) => setTotalAcumuladoM3(e.target.value)} placeholder="0,00" className={inputClass} />
            </Field>
            <Field label="Quantidade total (PU)">
              <input type="text" inputMode="numeric" value={qtdTotalPu} onChange={(e) => setQtdTotalPu(e.target.value)} placeholder="0" className={inputClass} />
            </Field>
          </div>
        </Card>

        <Card className="print:border-0 print:bg-transparent print:p-0 print:shadow-none">
          <CardTitle step={3} description="Encunhamento, observações e registro fotográfico.">Validação e informações</CardTitle>

          <fieldset className="mb-5 print:hidden">
            <legend className="mb-1.5 text-sm font-medium text-ink-muted">Concretagem / encunhamento dos pilares</legend>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" aria-pressed={encunhamento === "sim"} onClick={() => setEncunhamento("sim")} className={opcaoClass(encunhamento === "sim")}>Sim{encunhamento === "sim" && <IconCheck size={16} />}</button>
              <button type="button" aria-pressed={encunhamento === "nao"} onClick={() => setEncunhamento("nao")} className={opcaoClass(encunhamento === "nao")}>Não{encunhamento === "nao" && <IconCheck size={16} />}</button>
            </div>
          </fieldset>
          <p className="mb-4 hidden border-b border-gray-300 pb-2 print:block"><span className="font-semibold text-gray-600">Concretagem / encunhamento:</span> <span className="ml-2 uppercase text-black">{encunhamento || "Não informado"}</span></p>

          <div className="mb-5 flex gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-amber-100/90 print:border-0 print:bg-transparent print:p-0 print:text-gray-500">
            <IconInfo size={18} className="mt-px shrink-0 text-amber-400 print:hidden" />
            <ul className="space-y-1">
              <li>Programação de agregado deve ser comunicada com 1 dia de antecedência.</li>
              <li>Programação de equipamento do cliente: comunicar com 1 dia de antecedência.</li>
            </ul>
          </div>

          <Field label="Informações adicionais / observações" className="mb-5">
            <textarea rows={4} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} className={`${inputClass} resize-y print:hidden`} placeholder="Relate eventos importantes, atrasos..." />
            <span className="hidden min-h-[80px] w-full whitespace-pre-wrap border-b border-gray-300 pb-2 text-black print:block">{observacoes || "Nenhuma observação registrada."}</span>
          </Field>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink-muted print:text-gray-600">Registro fotográfico</span>
            <div className="print:hidden">
              <input type="file" id="cameraInput" accept="image/*" multiple onChange={processarFoto} className="peer sr-only" />
              <label htmlFor="cameraInput" className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line-strong bg-field/60 p-6 text-ink-muted transition-colors hover:border-brand-500/60 hover:text-brand-300 peer-focus-visible:border-brand-500 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-400">
                {comprimindo ? <><IconSpinner size={22} className="text-brand-400" /><span className="text-sm">Processando imagens...</span></> : <><IconCamera size={24} /><span className="text-sm font-medium">Adicionar fotos</span><span className="text-xs text-ink-subtle">Câmera ou galeria</span></>}
              </label>
            </div>

            {fotos.length > 0 && (
              <div className={`mt-4 grid gap-3 print:gap-2 print:break-inside-avoid ${fotos.length === 1 ? 'mx-auto max-w-sm grid-cols-1' : fotos.length === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'}`}>
                {fotos.map((url, i) => (
                  <div key={i} className="relative flex justify-center overflow-hidden rounded-lg border border-line bg-field print:break-inside-avoid print:rounded-none print:border-none">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Evidência ${i + 1}`} className="h-auto w-full object-cover print:max-h-[250px] print:object-contain" />
                    <button type="button" onClick={() => removerFoto(i)} aria-label={`Remover foto ${i + 1}`} className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-md bg-canvas/80 text-ink backdrop-blur transition-colors hover:bg-red-600 print:hidden">
                      <IconX size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        <Card className="space-y-3 print:hidden">
          <Button type="submit" size="lg" block loading={enviando}><IconSave size={18} />{enviando ? "Processando..." : montagemConfirmada ? "Salvar edição confirmada" : "Salvar rascunho"}</Button>
          {idSalvo && !montagemConfirmada && pecasMontadas.length > 0 && <Button variant="success" size="lg" block onClick={confirmarDiario} disabled={enviando}><IconCheck size={18} />Confirmar diário e debitar peças</Button>}
          <div className="grid grid-cols-2 gap-3">
            {idSalvo && online
              ? <BotaoPdf url={`/api/relatorios/diarios/${idSalvo}`} nomePadrao="diario.pdf" variant="secondary" block>Salvar PDF</BotaoPdf>
              : <Button variant="secondary" onClick={exportarPDF}><IconDownload size={17} />Salvar PDF</Button>}
            <Button variant="secondary" onClick={compartilharDiario}><IconShare size={17} />Compartilhar</Button>
          </div>
        </Card>
      </form>
      <ConfirmDialog open={confirmacaoAberta} title="Confirmar diário" description="As peças selecionadas serão debitadas do saldo da obra. Esta operação fica registrada na auditoria." confirmLabel="Confirmar e debitar" busy={enviando} onCancel={() => setConfirmacaoAberta(false)} onConfirm={() => void executarConfirmacao()} />
    </Page>
  );
}
