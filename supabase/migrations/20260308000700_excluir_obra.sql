begin;

-- Minimal registry kept after a work is deleted: who removed what and how much
-- data went with it. It holds no diary content, only totals.
create table if not exists public.obras_excluidas (
  id uuid primary key default gen_random_uuid(),
  obra_id uuid not null,
  nome_obra text not null,
  cidade text,
  totais jsonb not null,
  excluida_por uuid references auth.users(id) on delete set null,
  excluida_em timestamptz not null default now()
);

alter table public.obras_excluidas enable row level security;
revoke all on public.obras_excluidas from public, anon, authenticated;
grant select on public.obras_excluidas to authenticated;

drop policy if exists "Administradores leem obras excluidas" on public.obras_excluidas;
create policy "Administradores leem obras excluidas"
on public.obras_excluidas for select to authenticated
using (public.usuario_atual_eh_administrador());

-- Deletes a work and its whole history in a single transaction. Every foreign
-- key to obras/diarios stays ON DELETE RESTRICT, so no other path can remove
-- history by accident; this function is the only one that does it.
create or replace function public.excluir_obra(p_obra_id uuid, p_nome_confirmacao text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $func$
declare
  v_obra public.obras%rowtype;
  v_usuario uuid := auth.uid();
  v_diarios uuid[];
  v_totais jsonb;
begin
  if v_usuario is null or not public.usuario_atual_eh_administrador() then
    raise exception 'Apenas administradores podem excluir obras.' using errcode = '42501';
  end if;

  select * into v_obra from public.obras where id = p_obra_id for update;
  if not found then
    raise exception 'Obra nao encontrada.' using errcode = 'P0002';
  end if;
  if p_nome_confirmacao is null
     or lower(btrim(p_nome_confirmacao)) <> lower(btrim(v_obra.nome_obra)) then
    raise exception 'O nome digitado nao confere com o nome da obra.' using errcode = '22023';
  end if;

  select coalesce(array_agg(id), '{}') into v_diarios
  from (select id from public.diarios where obra_id = p_obra_id for update) d;

  v_totais := jsonb_build_object(
    'diarios', cardinality(v_diarios),
    'itens_montagem', (select count(*) from public.diario_itens_montagem where obra_id = p_obra_id),
    'pecas', (select count(*) from public.obra_pecas where obra_id = p_obra_id),
    'importacoes', (select count(*) from public.catalogo_importacoes where obra_id = p_obra_id)
  );

  delete from public.diario_montagem_auditoria where diario_id = any(v_diarios);
  delete from public.diario_montagem_operacoes where diario_id = any(v_diarios);
  delete from public.diario_itens_montagem where obra_id = p_obra_id or diario_id = any(v_diarios);
  delete from public.diario_obra_migracao_auditoria where diario_id = any(v_diarios) or obra_id_atribuido = p_obra_id;
  delete from public.diario_obra_conciliacao_pendente where diario_id = any(v_diarios);
  delete from public.diarios where id = any(v_diarios);
  delete from public.obra_pecas where obra_id = p_obra_id;
  delete from public.obra_localizacoes where obra_id = p_obra_id;
  delete from public.catalogo_importacoes where obra_id = p_obra_id;
  delete from public.obras where id = p_obra_id;

  insert into public.obras_excluidas (obra_id, nome_obra, cidade, totais, excluida_por)
  values (v_obra.id, v_obra.nome_obra, v_obra.cidade, v_totais, v_usuario);

  return jsonb_build_object('obra_id', v_obra.id, 'nome_obra', v_obra.nome_obra) || v_totais;
end;
$func$;

revoke all on function public.excluir_obra(uuid, text) from public, anon;
grant execute on function public.excluir_obra(uuid, text) to authenticated;

commit;
