-- Ferramentas: só as 6 principais, sem abas; professores no mesmo cenário da foto da Cláudia Viscardi
create or replace function pg_temp.enxuto(l jsonb) returns jsonb language sql as $f$
  select jsonb_set(jsonb_set(jsonb_set(l,
    '{ferramentas,itens}', (select jsonb_agg(x - 'grupo' order by array_position(array[0,2,13,14,19,7], (x->>'mock')::int))
                            from jsonb_array_elements(l->'ferramentas'->'itens') x where (x->>'mock')::int in (0,2,13,14,19,7))),
    '{ferramentas,texto}', to_jsonb('A demonstração mostra a unidade. Estas são as ferramentas que trabalham em volta dela: do <strong>primeiro destaque</strong> à <strong>nota da discursiva</strong>.'::text)),
    '{cursos,itens}', (select jsonb_agg(case x->>'professor'
        when 'Thales Castro' then x || '{"foto":"landing/fotos/sala2-thales.webp"}'
        when 'Luiz Paloschi' then x || '{"foto":"landing/fotos/sala2-paloschi.webp"}'
        when 'José Pimenta' then x || '{"foto":"landing/fotos/sala2-jose.webp"}'
        when 'Regina Araujo' then x || '{"foto":"landing/fotos/sala2-regina.webp"}'
        when 'Giovanna Souza' then x || '{"foto":"landing/fotos/sala2-giovanna.webp"}'
        when 'Juliana Barreto' then x || '{"foto":"landing/fotos/sala2-juliana.webp"}'
        else x end order by o) from jsonb_array_elements(l->'cursos'->'itens') with ordinality t(x, o)))
$f$;
update conteudo.platform_config c set landing = pg_temp.enxuto(c.landing), landing_draft = pg_temp.enxuto(coalesce(c.landing_draft, c.landing)), updated_at = now()
where c.id = 'default'
returning (select string_agg(x->>'numero', ' | ') from jsonb_array_elements(landing->'ferramentas'->'itens') x) ferramentas,
          (select string_agg(right(x->>'foto', 22), ' | ') from jsonb_array_elements(landing->'cursos'->'itens') x) fotos;
