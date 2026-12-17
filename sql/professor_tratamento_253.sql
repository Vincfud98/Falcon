-- SQL 253 (17/12/2026): como a pessoa que ensina é tratada, "Prof." ou "Profa.".
-- Aparece no telegrama da República (Baixar texto para estudo). Quem preenche é a equipe, no cadastro de professores;
-- vazio = sai só o nome. O banco não adivinha nada pelo nome.
alter table conteudo.professors add column if not exists tratamento text;
alter table conteudo.professors drop constraint if exists professors_tratamento_ok;
alter table conteudo.professors add constraint professors_tratamento_ok
  check (tratamento is null or tratamento in ('Prof.', 'Profa.'));
comment on column conteudo.professors.tratamento is
  'Prof. ou Profa., escolhido pela equipe no cadastro. Vazio: o nome sai sozinho.';
-- Primeira carga, uma vez só: vale o CARGO que a equipe já escreveu ("Professora", "Professor e Diplomata").
-- Quem está como "Coordenação", "Diplomata" etc. fica vazio, para a equipe escolher.
update conteudo.professors
   set tratamento = case when role ~* '^\s*professora\M' then 'Profa.' else 'Prof.' end
 where tratamento is null and role ~* '^\s*professora?\M';
notify pgrst, 'reload schema';
select (select count(*) from conteudo.professors) as total,
       (select count(*) from conteudo.professors where tratamento = 'Profa.') as profa,
       (select count(*) from conteudo.professors where tratamento = 'Prof.') as prof,
       has_column_privilege('anon', 'conteudo.professors', 'tratamento', 'select') as visitante_le,
       has_column_privilege('authenticated', 'conteudo.professors', 'tratamento', 'update') as painel_grava,
       (select string_agg(name || ' [' || coalesce(role, '') || ']', ' | ' order by id)
          from conteudo.professors where tratamento is null) as vazios,
       (select string_agg(tratamento || ' ' || name, ' | ' order by id)
          from conteudo.professors where tratamento is not null) as preenchidos;
