-- SQL 253 · The Peregrine Herald: "Já caiu na prova" só com itens do assunto da notícia, contagem do que o aluno vê
-- e texto de 130 a 160 palavras em até 2 parágrafos (pedido da equipe, 21/12/2026).
--
-- Antes: o banco mandava para a IA os 14 itens do tópico inteiro do edital (ex.: "paz e segurança"), mesmo os que não têm
-- nenhuma palavra da notícia, e a IA era obrigada a escolher 8; o aluno via "129 itens de prova sobre o assunto", que era a
-- contagem do tópico inteiro (na notícia da UNIFIL, 165).
-- Agora:
--   1. conteudo.news_ger_itens só manda itens com pelo menos uma palavra-chave da notícia (ordem: mais palavras em comum,
--      depois o mais recente). Sem palavra-chave no pedido, segue como antes.
--   2. aluno.news_edicao conta os itens que a notícia mostra (os escolhidos), não o tópico inteiro.
--   3. A receita (ia.prompts, news-edicao) passa a pedir 130 a 160 palavras em até 2 parágrafos e até 8 itens do mesmo assunto.
-- As três mudanças trocam só trechos da definição atual e param tudo se algum trecho não for achado.

do $$
declare
  d text; n text;
begin
  -- 1. candidatos do "Já caiu": só itens com palavra da notícia
  d := pg_get_functiondef('conteudo.news_ger_itens(uuid[], text[], integer)'::regprocedure);
  n := replace(d, 'from pont p where p.key is not null order by',
                  'from pont p where p.key is not null and (p.acertos > 0 or not exists (select 1 from pal)) order by');
  if n = d then raise exception 'news_ger_itens: trecho não achado'; end if;
  execute n;

  -- 2. a contagem que o aluno vê é a dos itens da notícia
  d := pg_get_functiondef('aluno.news_edicao(integer)'::regprocedure);
  n := regexp_replace(d,
    '''tot'',\s*\(select count\(distinct it\.item\) from itens it where it\.raiz = any\(ns\.edital_topic_ids\)\),\s*''anos'',\s*\(select count\(distinct it\.year\) from itens it where it\.raiz = any\(ns\.edital_topic_ids\)\),',
    '''tot'', coalesce(cardinality(ns.itens_caiu), 0), ''anos'', (select count(distinct q.year) from questoes.tf_items i join questoes.questions q on q.id = i.question_id where i.id = any(ns.itens_caiu)),');
  if n = d then raise exception 'news_edicao: trecho não achado'; end if;
  execute n;
end $$;

-- 3. a receita (versão 10)
do $$
declare
  s text; o text;
begin
  select system_instructions into s from ia.prompts where slug = 'news-edicao';
  o := s;
  s := replace(s, 'a equipe cortou para 150 a 240, e essa é a medida.',
    'a equipe cortou para 150 a 240. A versão 10 (21/12/2026, pedido da equipe) fixou a medida: de 130 a 160 palavras em no máximo 2 parágrafos, e o "Já caiu" só com itens do mesmo assunto da notícia.');
  s := replace(s, '| umas 130 a 200 palavras; a manchete e a notícia maior, até umas 280. É referência, não cota (ver "O meio-termo" e "Parágrafos") |',
    '| de 130 a 160 palavras, em no máximo 2 parágrafos; vale para todas, a manchete e a notícia maior também (ver "Parágrafos") |');
  s := replace(s, '- Fato simples (uma nota breve do Itamaraty): umas 100 a 130 palavras.',
    '- Toda notícia, do fato simples à manchete: de 130 a 160 palavras, em no máximo 2 parágrafos.');
  s := regexp_replace(s, '\n- Notícia comum: umas 130 a 200 palavras\.', '');
  s := regexp_replace(s, '\n- Manchete e notícia maior: até umas 280 palavras\.', '');
  s := replace(s, 'Um parágrafo só serve para o fato simples; dois ou três parágrafos curtos servem bem à notícia comum; a manchete e a notícia maior podem ter quatro.',
    'No máximo 2 parágrafos em qualquer notícia, a manchete também: o primeiro com o fato; o segundo com o que está por trás dele, a posição do Brasil ou o que vem depois.');
  s := replace(s, '8 por notícia: os mais recentes e os mais ligados ao fato. Quem escolhe os itens é o banco, não você.',
    'Até 8 por notícia, só os que tratam do mesmo assunto da notícia (o fato, o órgão, o acordo, o país ou o conceito dela), nunca só do tema amplo do tópico: um item sobre a reforma do Conselho de Segurança não entra numa notícia sobre a UNIFIL só porque os dois são de paz e segurança. Melhor 3 itens certeiros que 8 soltos; nenhum, se nenhum tratar do assunto. O banco traz os candidatos (os que têm palavras da notícia); você escolhe.');
  if s = o or s like '%umas 130 a 200%' or s like '%Quem escolhe os itens é o banco%' or s like '%podem ter quatro%' then
    raise exception 'receita: algum trecho não foi achado';
  end if;
  update ia.prompts set system_instructions = s, updated_at = now() where slug = 'news-edicao';
end $$;
