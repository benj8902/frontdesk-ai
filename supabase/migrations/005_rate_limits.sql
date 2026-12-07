create table rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);
alter table rate_limits enable row level security; -- no policies: server only
create index on rate_limits (window_start);

-- Counts one hit and says whether it's within the limit. One atomic statement,
-- so two requests at the same moment can't both slip through.
create or replace function hit_rate_limit(p_key text, p_window_seconds int, p_max int)
returns boolean language plpgsql as $$
declare
  v_window timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_count int;
begin
  insert into rate_limits (key, window_start, count) values (p_key, v_window, 1)
  on conflict (key, window_start) do update set count = rate_limits.count + 1
  returning count into v_count;

  if random() < 0.01 then -- occasional cleanup of old windows
    delete from rate_limits where window_start < now() - interval '2 days';
  end if;

  return v_count <= p_max;
end $$;

revoke execute on function hit_rate_limit(text, int, int) from public, anon, authenticated;