-- Local coverage for deleting a work with its whole history.
-- Run only against the local Supabase instance; everything is rolled back.
begin;

do $excluir$
declare
  obra_a uuid := gen_random_uuid();
  obra_b uuid := gen_random_uuid();
  local_a uuid := gen_random_uuid();
  importacao_a uuid := gen_random_uuid();
  peca_a uuid := gen_random_uuid();
  diario_a uuid;
  diario_b uuid;
  resultado jsonb;
begin
  insert into public.obras (id, nome_obra, cidade) values
    (obra_a, 'Obra exclusao local A', 'Teste'), (obra_b, 'Obra exclusao local B', 'Teste');
  insert into public.catalogo_importacoes (id, obra_id, revisao, nome_arquivo, hash_arquivo, tamanho_bytes, status, resumo, criado_por) values
    (importacao_a, obra_a, 1, 'exclusao-local.xlsx', repeat('7', 64), 1024, 'aplicada', '{}'::jsonb, '10000000-0000-0000-0000-000000000001');
  insert into public.obra_localizacoes (id, obra_id, nome) values (local_a, obra_a, 'Pavimento teste');
  insert into public.obra_pecas (id, obra_id, localizacao_id, importacao_id, tipo, codigo, quantidade_prevista, volume_unitario_m3) values
    (peca_a, obra_a, local_a, importacao_a, 'VR', 'VR900', 3, 0.5);

  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
  execute 'set local role authenticated';

  insert into public.diarios (obra_id, obra, cidade, data_registro) values (obra_a, 'Obra exclusao local A', 'Teste', current_date) returning id into diario_a;
  insert into public.diarios (obra_id, obra, cidade, data_registro) values (obra_b, 'Obra exclusao local B', 'Teste', current_date) returning id into diario_b;
  perform public.aplicar_montagem_diario(diario_a, jsonb_build_array(jsonb_build_object('obra_peca_id', peca_a, 'quantidade', 2)), 'confirmar', '00000000-0000-0000-0000-000000000701', null);

  begin
    perform public.excluir_obra(obra_a, 'Obra exclusao local A');
    raise exception 'Colaborador excluiu obra';
  exception when insufficient_privilege then null;
  end;

  begin
    delete from public.diarios where id = diario_a;
    if exists (select 1 from public.diarios where id = diario_a) then null; else raise exception 'Diario foi excluido fora da funcao'; end if;
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);

  begin
    perform public.excluir_obra(obra_a, 'Outra obra');
    raise exception 'Nome de confirmacao divergente foi aceito';
  exception when invalid_parameter_value then null;
  end;

  resultado := public.excluir_obra(obra_a, '  obra EXCLUSAO local a ');
  if (resultado->>'diarios')::int <> 1 or (resultado->>'pecas')::int <> 1 or (resultado->>'itens_montagem')::int <> 1 then
    raise exception 'Totais da exclusao incorretos: %', resultado;
  end if;

  execute 'reset role';

  if exists (select 1 from public.obras where id = obra_a) then raise exception 'Obra nao foi excluida'; end if;
  if exists (select 1 from public.diarios where obra_id = obra_a) then raise exception 'Diarios da obra permaneceram'; end if;
  if exists (select 1 from public.diario_itens_montagem where obra_id = obra_a) then raise exception 'Itens de montagem permaneceram'; end if;
  if exists (select 1 from public.diario_montagem_auditoria where diario_id = diario_a) then raise exception 'Auditoria de montagem permaneceu'; end if;
  if exists (select 1 from public.diario_montagem_operacoes where diario_id = diario_a) then raise exception 'Operacoes de montagem permaneceram'; end if;
  if exists (select 1 from public.obra_pecas where obra_id = obra_a) then raise exception 'Pecas permaneceram'; end if;
  if exists (select 1 from public.obra_localizacoes where obra_id = obra_a) then raise exception 'Localizacoes permaneceram'; end if;
  if exists (select 1 from public.catalogo_importacoes where obra_id = obra_a) then raise exception 'Importacoes permaneceram'; end if;
  if not exists (select 1 from public.obras_excluidas where obra_id = obra_a and excluida_por = '10000000-0000-0000-0000-000000000001') then
    raise exception 'Registro da exclusao nao foi gravado';
  end if;
  if not exists (select 1 from public.diarios where id = diario_b) then raise exception 'Diario de outra obra foi afetado'; end if;
end $excluir$;

rollback;
