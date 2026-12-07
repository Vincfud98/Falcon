-- ════════════════════════════════════════════════════════════════════════
-- Disparos automáticos pelo WhatsApp da Kátia (Kommo)            2026-12-03
--
-- Como funciona:
--   1) crm.disparos_avaliar() (pg_cron, a cada 15 min) olha o comportamento
--      na Falcon e coloca na FILA (crm.disparos) quem se encaixa numa regra.
--      A chave única de cada item impede repetir a mesma mensagem.
--   2) A edge function kommo-disparo (pg_cron, a cada 5 min) pega NO MÁXIMO
--      1 item por vez em crm.disparo_proximo(), que só libera se:
--        - o sistema está ativo e é horário comercial (9h às 20h, Brasília);
--        - não passou do limite por hora nem do intervalo mínimo entre envios;
--        - a pessoa não recebeu nada nas últimas 24h (de nenhuma regra);
--        - em modo de teste, o telefone está na lista de teste.
--      Ela cria/atualiza o lead no Kommo com o texto e roda o Salesbot, que
--      manda pelo WhatsApp Lite da Kátia. A resposta cai no chat da Kátia.
--
-- Liga/desliga e ajustes: tabela crm.disparos_config (linha id = 1).
-- Textos das mensagens: tabela crm.disparos_regras (dá pra editar).
-- Quem pediu pra não receber: crm.disparos_bloqueio.
-- ════════════════════════════════════════════════════════════════════════

-- ── Configuração ──────────────────────────────────────────────────────────
create table if not exists crm.disparos_config (
  id                   int primary key default 1 check (id = 1),
  ativo                boolean not null default false,  -- liga o envio
  modo_teste           boolean not null default true,   -- só manda p/ telefones_teste
  telefones_teste      text[]  not null default '{}',   -- só dígitos, com 55
  max_por_hora         int     not null default 6,
  max_por_dia          int     not null default 50,
  intervalo_min        int     not null default 10,      -- minutos entre um envio e outro
  hora_ini             int     not null default 9,      -- horário de Brasília
  hora_fim             int     not null default 20,
  kommo_pipeline_id    bigint  default 7939043,         -- Alunos e leads
  kommo_status_id      bigint,                          -- etapa "Falcon · Disparo automático"
  kommo_responsavel_id bigint,                          -- usuário da Kátia no Kommo
  kommo_campo_msg_id   bigint,                          -- campo do lead "Mensagem Falcon"
  kommo_salesbot_id    bigint,                          -- Salesbot que manda o campo pelo WhatsApp Lite
  atualizado_em        timestamptz not null default now()
);
insert into crm.disparos_config (id) values (1) on conflict do nothing;
-- 07/12: dias mínimos entre duas mensagens automáticas para a MESMA pessoa (era 24h fixo;
-- a regra semanal mandava a mesma mensagem toda semana).
alter table crm.disparos_config add column if not exists intervalo_pessoa_dias int not null default 14;

-- ── Regras e textos ───────────────────────────────────────────────────────
-- {{nome}} = primeiro nome; {{curso}} = curso/matéria/módulo da regra.
create table if not exists crm.disparos_regras (
  regra       text primary key,
  ativo       boolean not null default true,
  titulo      text not null,
  prioridade  int  not null default 5,   -- maior sai primeiro
  mensagem    text not null
);
insert into crm.disparos_regras (regra, titulo, prioridade, mensagem) values
 ('pagamento_recusado', 'Pagamento recusado na Greenn', 10,
  'Oi, {{nome}}! Tudo bem? Aqui é a Kátia, do Grupo Ubique.

Vi que você tentou adquirir o curso {{curso}} pela Falcon, mas o pagamento não foi aprovado. Ficou com alguma dificuldade na hora de finalizar? Posso te ajudar a concluir sua inscrição!'),
 ('checkout_abandonado', 'Clicou em comprar e não comprou (2h depois)', 9,
  'Oi, {{nome}}! Tudo bem? Aqui é a Kátia, do Grupo Ubique.

Vi que você acessou a página do curso {{curso}} pela Falcon e demonstrou interesse em fazer sua inscrição, mas não chegou a concluir a compra. Ficou com alguma dúvida? Posso te ajudar!'),
 ('interesse_outro_curso', 'Aluno clicou 2+ vezes no mesmo dia em outro curso', 8,
  'Oi, {{nome}}! Tudo bem? Aqui é a Kátia, do Grupo Ubique.

Vi que você acessou algumas vezes o curso {{curso}} pela Falcon. Como você já é nosso aluno, queria te apresentar as condições especiais que temos para quem deseja ampliar a preparação. Quer conhecer?'),
 ('lead_quente', 'Lead quente (tag do painel)', 7,
  'Oi, {{nome}}! Tudo bem? Aqui é a Kátia, do Grupo Ubique.

Vi que você tem explorado bastante os cursos e recursos da Falcon. Queria saber se está pensando em dar um próximo passo na sua preparação para o CACD. Posso te apresentar as opções disponíveis e ajudar a encontrar a melhor para o seu momento!'),
 ('pro_vencido', 'Falcon PRO venceu há 14 dias e não renovou', 6,
  'Oi, {{nome}}! Tudo bem? Aqui é a Kátia, do Grupo Ubique.

Percebi que sua assinatura da Falcon PRO venceu e queria saber se você tem interesse em continuar aproveitando os recursos da plataforma. Se quiser renovar, posso te ajudar com isso!'),
 ('falcoins_zerados', 'Falcoins zerados e uso intenso do tutor', 6,
  'Oi, {{nome}}! Tudo bem? Aqui é a Kátia, do Grupo Ubique.

Vi que você tem aproveitado bastante o tutor da Falcon! Seus Falcoins acabaram, mas você pode adquirir novos pacotes para continuar utilizando o recurso. Quer que eu te apresente as opções disponíveis?'),
 ('concluiu_modulo', 'Terminou um módulo (exceto prep completo)', 5,
  'Oi, {{nome}}! Tudo bem? Aqui é a Kátia, do Grupo Ubique.

Parabéns por concluir o módulo {{curso}}! É muito bom acompanhar seu avanço nos estudos. Se quiser continuar evoluindo na sua preparação, posso te apresentar outras opções de cursos que complementam seus estudos. Quer conhecer?'),
 ('sumiu_3_dias', 'Criou conta e não voltou em 7 dias', 4,
  'Oi, {{nome}}! Tudo bem? Aqui é a Kátia, do Grupo Ubique.

Vi que você criou sua conta na Falcon e queria saber se conseguiu conhecer a plataforma. Se precisar de ajuda para começar ou quiser entender melhor os recursos disponíveis, pode contar comigo!'),
 ('conta_gratis_semanal', 'Conta grátis que usa o banco de questões (1x por semana)', 3,
  'Oi, {{nome}}! Tudo bem? Aqui é a Kátia, do Grupo Ubique.

Vi que você está aproveitando o banco de questões da Falcon para treinar! Se quiser dar um passo a mais na sua preparação para o CACD, temos preparatórios completos que podem ajudar nesse processo. Quer conhecer as opções e descobrir qual combina mais com seu momento?')
on conflict (regra) do update set titulo = excluded.titulo, mensagem = excluded.mensagem;

-- ── Opt-out ───────────────────────────────────────────────────────────────
create table if not exists crm.disparos_bloqueio (
  phone     text primary key,              -- só dígitos, com 55
  motivo    text,
  criado_em timestamptz not null default now()
);

-- ── Fila ──────────────────────────────────────────────────────────────────
create table if not exists crm.disparos (
  id               bigserial primary key,
  chave            text not null unique,    -- impede repetir (regra + pessoa + período)
  regra            text not null references crm.disparos_regras(regra),
  client_id        uuid,
  user_id          uuid,
  nome             text,
  phone            text not null,
  curso            text,
  mensagem         text not null,
  prioridade       int  not null default 5,
  status           text not null default 'pendente'
                   check (status in ('pendente','enviando','enviado','erro','descartado')),
  criado_em        timestamptz not null default now(),
  expira_em        timestamptz not null default now() + interval '2 days',
  enviado_em       timestamptz,
  tentativas       int not null default 0,
  erro             text,
  kommo_lead_id    bigint,
  kommo_contact_id bigint,
  dados            jsonb not null default '{}'
);
create index if not exists disparos_status_idx on crm.disparos (status, prioridade desc, criado_em);
create index if not exists disparos_phone_idx  on crm.disparos (phone, enviado_em desc);

alter table crm.disparos          enable row level security;
alter table crm.disparos_config   enable row level security;
alter table crm.disparos_regras   enable row level security;
alter table crm.disparos_bloqueio enable row level security;
drop policy if exists disparos_admin on crm.disparos;
create policy disparos_admin on crm.disparos for select using (public.is_admin());
drop policy if exists disparos_config_admin on crm.disparos_config;
create policy disparos_config_admin on crm.disparos_config for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists disparos_regras_admin on crm.disparos_regras;
create policy disparos_regras_admin on crm.disparos_regras for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists disparos_bloqueio_admin on crm.disparos_bloqueio;
create policy disparos_bloqueio_admin on crm.disparos_bloqueio for all using (public.is_admin()) with check (public.is_admin());

-- ── Helpers ───────────────────────────────────────────────────────────────
-- Telefone → só dígitos com 55. Devolve null se não parecer celular BR.
create or replace function crm._disparo_fone(p text) returns text
language sql immutable as $$
  select case
    when d ~ '^55\d{10,11}$' then d
    when d ~ '^\d{10,11}$'  then '55' || d
    else null end
  from (select regexp_replace(coalesce(p,''), '\D', '', 'g') d) x
$$;

-- "Maria Clara Souza" → "Maria"
create or replace function crm._disparo_primeiro_nome(p text) returns text
language sql immutable as $$
  select coalesce(nullif(initcap(split_part(trim(coalesce(p,'')), ' ', 1)), ''), 'tudo bem')
$$;

-- buy_click grava a matéria como nome ("História do Brasil") ou como id ("9").
create or replace function crm._disparo_materia(p text) returns table(subject_id int, nome text)
language sql stable as $$
  select s.id, s.subject::text
  from conteudo.subjects s
  where (p ~ '^\d+$' and s.id = p::int)
     or (p !~ '^\d+$' and (lower(s.subject) = lower(trim(p))
                           or lower(trim(p)) like lower(s.subject) || ' %'))
  order by length(s.subject) desc
  limit 1
$$;

-- Tem o prep completo (Greenn 204542)? Então não oferecemos "próximo curso".
create or replace function crm._disparo_tem_completo(p_client uuid) returns boolean
language sql stable as $$
  select exists (
    select 1 from vendas.enrollments e
    join vendas.greenn_eventos g on g.sale_id::text = e.metadata->>'greenn_sale_id'
    where e.client_id = p_client and e.status = 'active'
      and g.greenn_product_id = 204542)
$$;

-- ── Avaliação das regras ──────────────────────────────────────────────────
create or replace function crm.disparos_avaliar() returns int
language plpgsql security definer set search_path = crm, public as $$
declare
  n int := 0; k int;
  semana text := to_char(now() at time zone 'America/Sao_Paulo', 'IYYY-IW');
  mes    text := to_char(now() at time zone 'America/Sao_Paulo', 'YYYY-MM');
  hoje   date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  -- Base: clientes com telefone válido, fora do opt-out, que não são da equipe.
  create temp table _p on commit drop as
    select c.id client_id, c.app_user_id user_id, c.email,
           crm._disparo_fone(c.phone) phone,
           crm._disparo_primeiro_nome(coalesce(u.full_name, c.full_name)) nome,
           exists (select 1 from vendas.enrollments e join catalogo.products p on p.id = e.product_id
                   where e.client_id = c.id and e.status = 'active' and p.kind = 'course'
                     and (e.ends_at is null or e.ends_at > now())) tem_curso,
           exists (select 1 from vendas.enrollments e
                   where e.client_id = c.id and e.status = 'active'
                     and (e.ends_at is null or e.ends_at > now())) tem_algo
    from crm.clients c
    left join crm.app_users u on u.id = c.app_user_id
    where crm._disparo_fone(c.phone) is not null
      and coalesce(u.role, 'student') = 'student'
      and crm._disparo_fone(c.phone) not in (select phone from crm.disparos_bloqueio);

  -- Matérias que cada cliente já tem (curso ativo).
  create temp table _tem on commit drop as
    select distinct e.client_id, p.subject_id
    from vendas.enrollments e join catalogo.products p on p.id = e.product_id
    where e.status = 'active' and p.subject_id is not null
      and (e.ends_at is null or e.ends_at > now());

  -- Cliques de compra resolvidos para matéria.
  create temp table _clk on commit drop as
    select w.client_id, w.created_at, m.subject_id, m.nome curso
    from crm.web_events w
    cross join lateral crm._disparo_materia(w.materia) m
    where w.event_type = 'buy_click' and w.client_id is not null
      and w.created_at > now() - interval '3 days';

  -- 1. Pagamento recusado na Greenn (na hora; some se depois pagou).
  insert into crm.disparos (chave, regra, client_id, user_id, nome, phone, curso, mensagem, prioridade, expira_em, dados)
  select 'recusado:' || g.sale_id, 'pagamento_recusado', p.client_id, p.user_id,
         coalesce(p.nome, crm._disparo_primeiro_nome(g.payload->'client'->>'name')),
         coalesce(p.phone, crm._disparo_fone(g.payload->'client'->>'cellphone')),
         coalesce(gp.nome, 'curso'), '', 10, now() + interval '1 day',
         jsonb_build_object('sale_id', g.sale_id, 'greenn_product_id', g.greenn_product_id)
  from vendas.greenn_eventos g
  left join vendas.greenn_produtos gp on gp.greenn_product_id = g.greenn_product_id
  left join lateral (select * from _p where lower(_p.email) = lower(g.email) limit 1) p on true
  where g.status = 'refused' and g.recebido_em > now() - interval '1 day'
    and coalesce(p.phone, crm._disparo_fone(g.payload->'client'->>'cellphone')) is not null
    and coalesce(p.phone, crm._disparo_fone(g.payload->'client'->>'cellphone')) not in (select phone from crm.disparos_bloqueio)
    and not exists (select 1 from vendas.greenn_eventos g2
                    where lower(g2.email) = lower(g.email) and g2.status = 'paid'
                      and g2.recebido_em > g.recebido_em)
  on conflict (chave) do nothing;
  get diagnostics k = row_count; n := n + k;

  -- 2. Clicou em comprar e não comprou (2h depois). Quem ainda não é aluno de curso.
  insert into crm.disparos (chave, regra, client_id, user_id, nome, phone, curso, mensagem, prioridade, expira_em)
  select distinct on (p.client_id)
         'checkout:' || p.client_id || ':' || c.subject_id || ':' || semana, 'checkout_abandonado',
         p.client_id, p.user_id, p.nome, p.phone, c.curso, '', 9, now() + interval '1 day'
  from _clk c join _p p on p.client_id = c.client_id
  where not p.tem_curso
    and c.created_at between now() - interval '2 days' and now() - interval '2 hours'
    and not exists (select 1 from _clk c2 where c2.client_id = c.client_id and c2.created_at > now() - interval '2 hours')
    and not exists (select 1 from vendas.enrollments e where e.client_id = p.client_id and e.created_at > c.created_at)
    and not exists (select 1 from _tem t where t.client_id = p.client_id and t.subject_id = c.subject_id)
  order by p.client_id, c.created_at desc
  on conflict (chave) do nothing;
  get diagnostics k = row_count; n := n + k;

  -- 3. Já é aluno e clicou 2+ vezes HOJE em outro curso. 1x por semana por curso.
  insert into crm.disparos (chave, regra, client_id, user_id, nome, phone, curso, mensagem, prioridade, expira_em)
  select 'interesse:' || p.client_id || ':' || c.subject_id || ':' || semana, 'interesse_outro_curso',
         p.client_id, p.user_id, p.nome, p.phone, min(c.curso), '', 8, now() + interval '1 day'
  from _clk c join _p p on p.client_id = c.client_id
  where p.tem_curso
    and (c.created_at at time zone 'America/Sao_Paulo')::date = hoje
    and not exists (select 1 from _tem t where t.client_id = p.client_id and t.subject_id = c.subject_id)
  group by p.client_id, p.user_id, p.nome, p.phone, c.subject_id
  having count(*) >= 2
  on conflict (chave) do nothing;
  get diagnostics k = row_count; n := n + k;

  -- 4. Lead quente (tag do painel) que ainda não comprou. 1x por mês.
  insert into crm.disparos (chave, regra, client_id, user_id, nome, phone, mensagem, prioridade, expira_em)
  select 'quente:' || p.client_id || ':' || mes, 'lead_quente',
         p.client_id, p.user_id, p.nome, p.phone, '', 7, now() + interval '3 days'
  from _p p
  join crm.client_tag_links l on l.client_id = p.client_id
  join crm.tags t on t.id = l.tag_id and t.slug = 'comp-lead-quente'
  where not p.tem_algo
  on conflict (chave) do nothing;
  get diagnostics k = row_count; n := n + k;

  -- 5. Falcon PRO (banco de questões) venceu há 14+ dias e não renovou. 1x por assinatura.
  insert into crm.disparos (chave, regra, client_id, user_id, nome, phone, curso, mensagem, prioridade, expira_em)
  select distinct on (p.client_id)
         'pro_vencido:' || e.id, 'pro_vencido', p.client_id, p.user_id, p.nome, p.phone,
         'Falcon PRO', '', 6, now() + interval '3 days'
  from vendas.enrollments e
  join catalogo.products pr on pr.id = e.product_id and pr.kind = 'question_bank'
  join _p p on p.client_id = e.client_id
  where e.ends_at between now() - interval '30 days' and now() - interval '14 days'
    and not exists (select 1 from vendas.enrollments e2
                    join catalogo.products pr2 on pr2.id = e2.product_id and pr2.kind = 'question_bank'
                    where e2.client_id = e.client_id and e2.status = 'active'
                      and (e2.ends_at is null or e2.ends_at > now()))
  order by p.client_id, e.ends_at desc
  on conflict (chave) do nothing;
  get diagnostics k = row_count; n := n + k;

  -- 6. Falcoins zerados e uso intenso do tutor (10+ perguntas em 14 dias). 1x por semana.
  insert into crm.disparos (chave, regra, client_id, user_id, nome, phone, mensagem, prioridade, expira_em)
  select 'falcoins:' || p.user_id || ':' || semana, 'falcoins_zerados',
         p.client_id, p.user_id, p.nome, p.phone, '', 6, now() + interval '3 days'
  from _p p
  join carteira.contas ct on ct.user_id = p.user_id and ct.saldo <= 0 and not coalesce(ct.ilimitado, false)
  where (select count(*) from ia.tutor_mensagens m
         where m.user_id = p.user_id and m.role in ('user','voice')
           and m.criado_em > now() - interval '14 days') >= 10
  on conflict (chave) do nothing;
  get diagnostics k = row_count; n := n + k;

  -- 7. Concluiu um módulo nos últimos 3 dias (exceto quem tem o prep completo).
  insert into crm.disparos (chave, regra, client_id, user_id, nome, phone, curso, mensagem, prioridade, expira_em)
  select distinct on (p.client_id)
         'concluiu:' || p.user_id || ':' || m.id, 'concluiu_modulo', p.client_id, p.user_id, p.nome, p.phone,
         m.title || ', de ' || s.subject, '', 5, now() + interval '3 days'
  from _p p
  join (select up.user_id, un.module_id, max(up.completed_at) fim
        from aluno.unit_progress up join conteudo.units un on un.id::text = up.unit_id::text
        where up.completed group by 1, 2) f on f.user_id = p.user_id
  join conteudo.modules m on m.id = f.module_id
  join conteudo.subjects s on s.id = m.subject_id
  where f.fim > now() - interval '3 days'
    and not crm._disparo_tem_completo(p.client_id)
    and not exists (select 1 from conteudo.units u2
                    where u2.module_id = m.id and coalesce(u2.status, 'published') = 'published'
                      and not exists (select 1 from aluno.unit_progress x
                                      where x.user_id = p.user_id and x.unit_id::text = u2.id::text and x.completed))
  order by p.client_id, f.fim desc
  on conflict (chave) do nothing;
  get diagnostics k = row_count; n := n + k;

  -- 8. Criou conta e não voltou em 7 dias. 1x por conta.
  insert into crm.disparos (chave, regra, client_id, user_id, nome, phone, mensagem, prioridade, expira_em)
  select 'sumiu:' || u.id, 'sumiu_3_dias', p.client_id, u.id, p.nome, p.phone, '', 4, now() + interval '3 days'
  from crm.app_users u join _p p on p.user_id = u.id
  where u.created_at between now() - interval '14 days' and now() - interval '7 days'
    and not exists (select 1 from aluno.student_responses r where r.user_id = u.id and r.created_at > u.created_at + interval '1 day')
    and not exists (select 1 from aluno.unit_progress x where x.user_id = u.id and x.last_seen_at > u.created_at + interval '1 day')
    and not exists (select 1 from ia.tutor_mensagens m where m.user_id = u.id and m.criado_em > u.created_at + interval '1 day')
  on conflict (chave) do nothing;
  get diagnostics k = row_count; n := n + k;

  -- 9. Conta grátis que usou o banco de questões (últimos 30 dias) e nunca comprou. 1x por semana.
  insert into crm.disparos (chave, regra, client_id, user_id, nome, phone, mensagem, prioridade, expira_em)
  select 'gratis:' || p.user_id || ':' || semana, 'conta_gratis_semanal',
         p.client_id, p.user_id, p.nome, p.phone, '', 3, now() + interval '5 days'
  from _p p
  where p.user_id is not null and not p.tem_algo
    and not exists (select 1 from vendas.enrollments e where e.client_id = p.client_id)
    and exists (select 1 from aluno.student_responses r
                where r.user_id = p.user_id and r.created_at > now() - interval '30 days')
  on conflict (chave) do nothing;
  get diagnostics k = row_count; n := n + k;

  -- Preenche o texto final (template da regra) e descarta o que expirou.
  update crm.disparos d
     set mensagem = replace(replace(replace(r.mensagem,
                              'Oi, {{nome}}!', coalesce('Oi, ' || d.nome || '!', 'Oi!')),  -- sem nome: "Oi! Tudo bem?"
                              '{{nome}}', coalesce(d.nome, '')),
                            '{{curso}}', coalesce(d.curso, 'o curso'))
    from crm.disparos_regras r
   where r.regra = d.regra and d.status = 'pendente' and d.mensagem = '';

  update crm.disparos set status = 'descartado', erro = 'regra desligada'
   where status = 'pendente' and regra in (select regra from crm.disparos_regras where not ativo);
  update crm.disparos set status = 'descartado', erro = coalesce(erro, 'expirou na fila')
   where status = 'pendente' and expira_em < now();
  -- "enviando" travado (função caiu no meio) volta pra fila
  update crm.disparos set status = 'pendente'
   where status = 'enviando' and enviado_em is null and criado_em < now() - interval '30 minutes'
     and tentativas < 3 and expira_em > now();

  return n;
end $$;

-- ── Próximo a enviar (respeita janela, limites e modo de teste) ───────────
-- Devolve no máximo 1 item e já o marca como "enviando".
create or replace function crm.disparo_proximo() returns setof crm.disparos
language plpgsql security definer set search_path = crm, public as $$
declare
  cfg crm.disparos_config;
  agora timestamp := now() at time zone 'America/Sao_Paulo';
  d crm.disparos;
begin
  select * into cfg from crm.disparos_config where id = 1;
  if not cfg.ativo then return; end if;
  if extract(hour from agora) < cfg.hora_ini or extract(hour from agora) >= cfg.hora_fim then return; end if;
  if (select count(*) from crm.disparos where status = 'enviado' and enviado_em > now() - interval '1 hour') >= cfg.max_por_hora then return; end if;
  if (select count(*) from crm.disparos where status = 'enviado' and enviado_em > now() - interval '1 day') >= cfg.max_por_dia then return; end if;
  -- folga de 30s: o cron roda a cada 5 min cravados
  if exists (select 1 from crm.disparos where status = 'enviado' and enviado_em > now() - make_interval(mins => cfg.intervalo_min) + interval '30 seconds') then return; end if;

  select * into d from crm.disparos x
  where x.status = 'pendente' and x.expira_em > now()
    and (not cfg.modo_teste or x.phone = any(cfg.telefones_teste))
    and x.phone not in (select phone from crm.disparos_bloqueio)
    -- no máximo 1 mensagem por pessoa a cada N dias (de qualquer regra; padrão 14)
    and not exists (select 1 from crm.disparos y
                    where y.phone = x.phone and y.status in ('enviado','enviando')
                      and coalesce(y.enviado_em, now()) > now() - make_interval(days => coalesce(cfg.intervalo_pessoa_dias, 14)))
    -- a mesma mensagem (regra) nunca vai duas vezes para a mesma pessoa
    and not exists (select 1 from crm.disparos y
                    where y.phone = x.phone and y.regra = x.regra and y.status = 'enviado')
  order by x.prioridade desc, x.criado_em
  limit 1
  for update skip locked;

  if d.id is null then return; end if;
  update crm.disparos set status = 'enviando', tentativas = tentativas + 1 where id = d.id
  returning * into d;
  return next d;
end $$;

-- ── Resultado do envio (chamado pela edge function) ───────────────────────
create or replace function crm.disparo_resultado(p_id bigint, p_ok boolean, p_erro text default null,
                                                 p_lead bigint default null, p_contato bigint default null)
returns void language sql security definer set search_path = crm, public as $$
  update crm.disparos set
    status = case when p_ok then 'enviado' when tentativas >= 3 then 'erro' else 'pendente' end,
    enviado_em = case when p_ok then now() else enviado_em end,
    erro = p_erro,
    kommo_lead_id = coalesce(p_lead, kommo_lead_id),
    kommo_contact_id = coalesce(p_contato, kommo_contact_id)
  where id = p_id
$$;

-- ── Teste: coloca na fila 1 mensagem de uma regra para um telefone de teste ──
-- Ex.: select crm.disparo_teste('5581999999999', 'checkout_abandonado', 'Vinicius', 'História Mundial');
create or replace function crm.disparo_teste(p_phone text, p_regra text, p_nome text default 'Vinicius',
                                             p_curso text default 'História Mundial')
returns bigint language plpgsql security definer set search_path = crm, public as $$
declare v_id bigint; r crm.disparos_regras;
begin
  select * into r from crm.disparos_regras where regra = p_regra;
  if r.regra is null then raise exception 'regra % não existe', p_regra; end if;
  insert into crm.disparos (chave, regra, nome, phone, curso, mensagem, prioridade, expira_em, dados)
  values ('teste:' || p_regra || ':' || crm._disparo_fone(p_phone) || ':' || extract(epoch from now())::bigint,
          p_regra, p_nome, crm._disparo_fone(p_phone), p_curso,
          replace(replace(r.mensagem, '{{nome}}', p_nome), '{{curso}}', p_curso),
          100, now() + interval '1 day', '{"teste":true}')
  returning id into v_id;
  return v_id;
end $$;

revoke all on function crm.disparos_avaliar(), crm.disparo_proximo(),
  crm.disparo_resultado(bigint, boolean, text, bigint, bigint),
  crm.disparo_teste(text, text, text, text) from public, anon, authenticated;
grant execute on function crm.disparo_proximo(), crm.disparo_resultado(bigint, boolean, text, bigint, bigint) to service_role;

-- ── Agendamentos ──────────────────────────────────────────────────────────
-- Avalia as regras a cada 15 min (só coloca na fila; não envia nada).
select cron.unschedule(jobid) from cron.job where jobname = 'disparos-avaliar';
select cron.schedule('disparos-avaliar', '*/15 * * * *', $$ select crm.disparos_avaliar(); $$);

-- O envio (edge function kommo-disparo) é agendado em sql/kommo_disparos_cron.sql,
-- depois que a função estiver publicada e o secret configurado.
