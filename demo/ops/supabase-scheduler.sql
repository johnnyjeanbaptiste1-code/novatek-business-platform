-- Run only in NovaTek AI Cloud (tuftsqnxycnpzragacxp).
-- Creates one narrowly scoped scheduler credential; never prints its plaintext.
-- Does not change authentication redirects or other applications' schedules.
begin;
create extension if not exists pg_cron;
create extension if not exists pg_net;
do $$ begin
 if not exists(select 1 from vault.secrets where name='novatek_business_scheduler_v1') then
  perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'novatek_business_scheduler_v1','NovaTek Business Management scheduler only');
 end if;
end $$;
select cron.schedule(
 'novatek-business-background-v1',
 '*/5 * * * *',
 $job$select net.http_post(
  url:='https://demo.novatekbusinesssolutions.com/api/internal/scheduled-tick',
  headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||(select decrypted_secret from vault.decrypted_secrets where name='novatek_business_scheduler_v1')),
  body:='{}'::jsonb,
  timeout_milliseconds:=30000
 );$job$
);
-- Pause until the matching app environment and build have been published.
select cron.alter_job(jobid,active:=false) from cron.job where jobname='novatek-business-background-v1';
commit;
-- Configure this hash, not the Vault secret, as SCHEDULER_TOKEN_SHA256 on the app.
select encode(extensions.digest(decrypted_secret,'sha256'),'hex') as scheduler_token_sha256
from vault.decrypted_secrets where name='novatek_business_scheduler_v1';
