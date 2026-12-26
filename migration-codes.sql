-- Run once in the Supabase SQL Editor (after supabase.sql and migration-admin.sql). Safe to run again.
create table if not exists email_codes(
  key text primary key, code_hash text not null, expires_at timestamptz not null,
  attempts int not null default 0, sent_at timestamptz not null default now(),
  window_start timestamptz not null default now(), sends int not null default 1);
alter table email_codes enable row level security;  -- no policies: only the server can read it

-- counts the attempt and checks the code in one step, so guesses cannot be raced
create or replace function check_code(k text, h text) returns boolean language plpgsql security definer set search_path=public as $$
declare saved text; begin
  update email_codes set attempts=attempts+1 where key=k and expires_at>now() and attempts<5 returning code_hash into saved;
  return coalesce(saved=h,false);
end $$;
revoke execute on function check_code(text,text) from public,anon,authenticated;
grant execute on function check_code(text,text) to service_role;
