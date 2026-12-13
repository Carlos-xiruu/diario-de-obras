"use client";

import { useState, useEffect } from "react";
import Link from 'next/link';
import { getErrorMessage } from '@/lib/errors';
import { buscarAcessoAtual } from '@/lib/services/acessos';
import { atualizarObra, excluirObra, listarObras } from '@/lib/services/obras';
import type { Obra, PapelUsuario } from '@/lib/types';
import { diarioUrl } from '@/lib/obras-navigation';
import { canManageObras } from '@/lib/permissions';
import { Alert, Button, ButtonLink, EmptyState, Field, Page, PageHeader, inputClass } from './components/ui';
import { ConfirmDialog } from './components/ConfirmDialog';
import { IconBoxes, IconBuilding, IconChart, IconFileText, IconHistory, IconMapPin, IconPencil, IconPlus, IconTrash } from './components/icons';

export default function Home() {
  const [obras, setObras] = useState<Obra[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [papel, setPapel] = useState<PapelUsuario | null>(null);

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [editNome, setEditNome] = useState("");
  const [editCidade, setEditCidade] = useState("");

  const [obraExcluindo, setObraExcluindo] = useState<Obra | null>(null);
  const [nomeConfirmacao, setNomeConfirmacao] = useState("");
  const [excluindo, setExcluindo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const carregarObras = async () => {
    try {
      setErro(null);
      setObras(await listarObras());
    } catch (error) {
      setObras([]);
      setErro(getErrorMessage(error, 'Não foi possível carregar as obras.'));
    }
  };

  const carregarAcesso = async () => {
    try {
      const acesso = await buscarAcessoAtual();
      setPapel(acesso?.ativo ? acesso.papel : null);
      if (!acesso?.ativo) {
        setErro('Sua conta não está autorizada para acessar os dados da empresa.');
      }
    } catch (error) {
      setErro(getErrorMessage(error, 'Não foi possível validar suas permissões.'));
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void carregarObras();
      void carregarAcesso();
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const iniciarEdicao = (obra: Obra) => {
    setEditandoId(obra.id);
    setEditNome(obra.nome_obra);
    setEditCidade(obra.cidade);
  };

  const salvarEdicao = async () => {
    if (!editNome || !editCidade) return;

    if (!editandoId) return;

    try {
      await atualizarObra(editandoId, { nome_obra: editNome, cidade: editCidade });
      setEditandoId(null);
      await carregarObras();
    } catch (error) {
      alert(`Erro ao atualizar obra: ${getErrorMessage(error, 'Tente novamente.')}`);
    }
  };

  const abrirExclusao = (obra: Obra) => {
    setObraExcluindo(obra);
    setNomeConfirmacao("");
  };

  const confirmarExclusao = async () => {
    if (!obraExcluindo) return;
    setExcluindo(true);
    try {
      const resultado = await excluirObra(obraExcluindo.id, nomeConfirmacao);
      setAviso(`Obra "${resultado.nome_obra}" excluída com ${resultado.diarios} diário(s), ${resultado.pecas} peça(s) e ${resultado.importacoes} importação(ões) de planilha.`);
      setObraExcluindo(null);
      setEditandoId(null);
      await carregarObras();
    } catch (error) {
      alert(`Erro ao excluir obra: ${getErrorMessage(error, 'Tente novamente.')}`);
    } finally {
      setExcluindo(false);
    }
  };

  const nomeConfere = Boolean(obraExcluindo) && nomeConfirmacao.trim().toLowerCase() === obraExcluindo?.nome_obra.trim().toLowerCase();

  const podeGerenciar = canManageObras(papel);

  return (
    <Page width="xl">
      <PageHeader
        eyebrow="Canteiros ativos"
        title="Obras"
        description="Selecione uma obra para registrar o diário de montagem."
        actions={<>
          <ButtonLink href="/historico" variant="secondary"><IconHistory size={17} />Histórico de diários</ButtonLink>
          {podeGerenciar && <ButtonLink href="/nova-obra"><IconPlus size={17} />Nova obra</ButtonLink>}
        </>}
      />

      {erro && <Alert tone="error">{erro}</Alert>}
      {aviso && <Alert tone="success" onClose={() => setAviso(null)}>{aviso}</Alert>}

      {obras === null ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map((item) => <div key={item} className="h-52 animate-pulse rounded-xl border border-line bg-surface" />)}
        </div>
      ) : obras.length === 0 ? (
        <EmptyState icon={<IconBuilding size={28} />} title="Nenhuma obra cadastrada" description="Cadastre a primeira obra para começar a registrar os diários de montagem." action={podeGerenciar && <ButtonLink href="/nova-obra"><IconPlus size={17} />Nova obra</ButtonLink>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {obras.map((obra) => (
            <article key={obra.id} className="group flex flex-col rounded-xl border border-line bg-surface p-5 shadow-sm shadow-black/20 transition-colors hover:border-line-strong">
              {editandoId === obra.id ? (
                <form className="flex flex-1 flex-col gap-4" onSubmit={(event) => { event.preventDefault(); void salvarEdicao(); }}>
                  <Field label="Nome da obra"><input autoFocus type="text" value={editNome} onChange={(e) => setEditNome(e.target.value)} className={inputClass} /></Field>
                  <Field label="Cidade"><input type="text" value={editCidade} onChange={(e) => setEditCidade(e.target.value)} className={inputClass} /></Field>
                  <div className="mt-auto flex gap-2">
                    <Button type="submit" block>Salvar</Button>
                    <Button variant="secondary" block onClick={() => setEditandoId(null)}>Cancelar</Button>
                  </div>
                  <Button variant="danger-outline" size="sm" block onClick={() => abrirExclusao(obra)}><IconTrash size={15} />Excluir obra e histórico</Button>
                </form>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold text-ink" title={obra.nome_obra}>{obra.nome_obra}</h2>
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted"><IconMapPin size={15} />{obra.cidade}</p>
                    </div>
                    {podeGerenciar && (
                      <button type="button" onClick={() => iniciarEdicao(obra)} aria-label={`Editar obra ${obra.nome_obra}`} className="shrink-0 rounded-md p-2 text-ink-subtle transition-colors hover:bg-surface-2 hover:text-ink [@media(hover:hover)]:md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100">
                        <IconPencil size={16} />
                      </button>
                    )}
                  </div>
                  <div className="mt-6 space-y-2">
                    <ButtonLink href={diarioUrl(obra)} block><IconFileText size={17} />Abrir diário</ButtonLink>
                    <div className="grid grid-cols-2 gap-2">
                      <ButtonLink href={`/obras/${obra.id}/pecas`} variant="secondary" size="sm"><IconBoxes size={16} />Peças</ButtonLink>
                      <ButtonLink href={`/obras/${obra.id}/dashboard`} variant="secondary" size="sm"><IconChart size={16} />Dashboard</ButtonLink>
                    </div>
                  </div>
                </>
              )}
            </article>
          ))}

          {podeGerenciar && (
            <Link href="/nova-obra" className="flex min-h-52 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line-strong text-ink-muted transition-colors hover:border-brand-500/60 hover:text-brand-300">
              <IconPlus size={24} />
              <span className="text-sm font-medium">Cadastrar obra</span>
            </Link>
          )}
        </div>
      )}
      <ConfirmDialog
        open={Boolean(obraExcluindo)}
        title="Excluir obra e todo o histórico"
        description="Serão apagados definitivamente a obra, todos os seus diários, as peças lançadas, o catálogo importado e a auditoria de montagem. Não há como desfazer."
        confirmLabel="Excluir definitivamente"
        danger
        busy={excluindo}
        confirmDisabled={!nomeConfere}
        onCancel={() => setObraExcluindo(null)}
        onConfirm={() => void confirmarExclusao()}
      >
        {obraExcluindo && <>
          <p className="mt-3 text-sm text-ink-muted">Se precisar guardar o histórico, <Link href={`/obras/${obraExcluindo.id}/relatorios`} className="font-medium text-brand-300 underline">baixe o PDF consolidado</Link> antes de excluir.</p>
          <Field label={`Digite o nome da obra para confirmar: ${obraExcluindo.nome_obra}`} className="mt-4">
            <input autoComplete="off" value={nomeConfirmacao} onChange={(event) => setNomeConfirmacao(event.target.value)} className={inputClass} />
          </Field>
        </>}
      </ConfirmDialog>
    </Page>
  );
}
