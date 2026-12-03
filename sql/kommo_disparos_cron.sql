-- ════════════════════════════════════════════════════════════════════════
-- Agendamentos dos disparos automáticos (WhatsApp da Kátia via Kommo).
-- Precisa de pg_cron + pg_net. Rodar DEPOIS de:
--   1. secret KOMMO_TOKEN no Supabase (Edge Functions > Secrets);
--   2. função kommo-disparo publicada com "Verify JWT" DESLIGADO.
-- O segredo do cron é gerado no banco (crm.disparos_config.cron_secret) e a
-- função confere o header contra ele. Ninguém digita chave.
alter table crm.disparos_config add column if not exists cron_secret text;
update crm.disparos_config
   set cron_secret = md5(random()::text || clock_timestamp()::text) || md5(random()::text || clock_timestamp()::text)
 where id = 1 and cron_secret is null;
-- ════════════════════════════════════════════════════════════════════════

-- Avalia as 9 regras e enche a fila a cada 15 min.
select cron.unschedule(jobid) from cron.job where jobname = 'disparos-avaliar';
select cron.schedule('disparos-avaliar', '*/15 * * * *', $$ select crm.disparos_avaliar(); $$);

-- Tenta mandar 1 mensagem a cada 5 min. Quem segura o ritmo é crm.disparo_proximo():
-- 1 a cada 10 min, 6/hora, 50/dia, 9h–20h, 1 por pessoa a cada 24h.
select cron.unschedule(jobid) from cron.job where jobname = 'kommo-disparo';
select cron.schedule('kommo-disparo', '*/5 * * * *',
  $cron$
  select net.http_post(
    url := 'https://kluqjqojxzpuiauuidwx.supabase.co/functions/v1/kommo-disparo',
    headers := jsonb_build_object('Content-Type','application/json','x-disparo-secret',
                                (select cron_secret from crm.disparos_config where id = 1)),
    body := '{}'::jsonb
  );
  $cron$);

-- Teste (modo_teste = true manda só para telefones_teste):
-- update crm.disparos_config set telefones_teste = array['55DDDNUMERO','55DDDNUMERO'], ativo = true where id = 1;
-- select crm.disparo_teste('55DDDNUMERO', 'checkout_abandonado', 'Vinicius', 'História Mundial');
-- Ir para produção:
-- update crm.disparos_config set modo_teste = false where id = 1;
-- Pausar tudo na hora:
-- update crm.disparos_config set ativo = false where id = 1;
