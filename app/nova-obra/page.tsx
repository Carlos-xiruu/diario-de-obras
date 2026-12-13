"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getErrorMessage } from '@/lib/errors';
import { buscarAcessoAtual } from '@/lib/services/acessos';
import { criarObra } from '@/lib/services/obras';
import { canManageObras } from '@/lib/permissions';
import { Button, ButtonLink, Card, Field, LoadingState, Page, PageHeader, inputClass } from '../components/ui';

export default function NovaObra() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [cidade, setCidade] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [autorizado, setAutorizado] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void buscarAcessoAtual().then((acesso) => {
        if (acesso?.ativo && canManageObras(acesso.papel)) {
          setAutorizado(true);
          return;
        }
        router.replace('/');
      }).catch(() => router.replace('/'));
    }, 0);

    return () => window.clearTimeout(timer);
  }, [router]);

  const cadastrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!autorizado) return;
    setSalvando(true);

    try {
      await criarObra({ nome_obra: nome, cidade });
      alert("Obra cadastrada com sucesso!");
      router.push("/");
      router.refresh();
    } catch (error) {
      alert(`Erro ao cadastrar obra: ${getErrorMessage(error, 'Tente novamente.')}`);
    } finally {
      setSalvando(false);
    }
  };

  if (!autorizado) {
    return <LoadingState label="Verificando permissões..." />;
  }

  return (
    <Page width="sm">
      <PageHeader back={{ href: '/', label: 'Obras' }} eyebrow="Abertura de obra" title="Nova obra" description="Cadastre o canteiro para começar a registrar os diários de montagem." />
      <Card>
        <form onSubmit={cadastrar} className="space-y-5">
          <Field label="Nome da obra / cliente">
            <input required type="text" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Galpão Logístico Lote 02" className={inputClass} />
          </Field>
          <Field label="Cidade e estado">
            <input required type="text" value={cidade} onChange={(e) => setCidade(e.target.value)} placeholder="Ex: Jaraguá do Sul, SC" className={inputClass} />
          </Field>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <ButtonLink href="/" variant="secondary">Cancelar</ButtonLink>
            <Button type="submit" loading={salvando}>{salvando ? 'Salvando...' : 'Cadastrar obra'}</Button>
          </div>
        </form>
      </Card>
    </Page>
  );
}
