-- Daksh Live: database setup for Supabase.
-- Paste this whole file into Supabase > SQL Editor > New query > Run. It is safe to run again.
-- It creates two tables (lv_rooms, lv_rows) and a set of functions. It does not touch any other table in your project.
-- Security model: both tables are locked (row level security on, no policies, no grants). The website can only call the
-- functions below with the public anon key. Trainer actions need the room PIN. Participants can only join and submit
-- answers while the trainer has the question open, and they can never read other people's answers.

create table if not exists public.lv_rooms (
  code         text primary key,
  pin_hash     text not null,
  state        jsonb not null default '{}'::jsonb,
  rev          integer not null default 0,
  fails        integer not null default 0,
  locked_until timestamptz,
  created_at   timestamptz not null default now()
);

create table if not exists public.lv_rows (
  id    bigint generated always as identity primary key,
  room  text not null references public.lv_rooms(code) on delete cascade,
  slide text not null,
  k     text not null,
  pid   text not null,
  name  text,
  v     jsonb not null,
  t     timestamptz not null default now()
);

create index if not exists lv_rows_room_id on public.lv_rows (room, id);
create index if not exists lv_rows_room_slide_pid on public.lv_rows (room, slide, pid);

alter table public.lv_rooms enable row level security;
alter table public.lv_rows  enable row level security;
revoke all on public.lv_rooms from anon, authenticated;
revoke all on public.lv_rows  from anon, authenticated;

-- ---------- internal helpers (not callable from the website) ----------

create or replace function public.lv_hash(p_code text, p_pin text) returns text
language sql immutable as $$
  select encode(sha256(convert_to(p_code || ':' || p_pin || ':dl1', 'UTF8')), 'hex');
$$;

-- Returns 'ok', 'no_room', 'locked' or 'bad_pin'. Eight wrong PINs lock the room for 60 seconds.
create or replace function public.lv_guard(p_code text, p_pin text) returns text
language plpgsql security definer set search_path = public as $$
declare r public.lv_rooms%rowtype;
begin
  select * into r from public.lv_rooms where code = p_code for update;
  if not found then return 'no_room'; end if;
  if r.locked_until is not null and r.locked_until > now() then return 'locked'; end if;
  if p_pin is null or r.pin_hash <> public.lv_hash(p_code, p_pin) then
    if r.fails + 1 >= 8 then
      update public.lv_rooms set fails = 0, locked_until = now() + interval '60 seconds' where code = p_code;
    else
      update public.lv_rooms set fails = fails + 1 where code = p_code;
    end if;
    return 'bad_pin';
  end if;
  if r.fails <> 0 or r.locked_until is not null then
    update public.lv_rooms set fails = 0, locked_until = null where code = p_code;
  end if;
  return 'ok';
end;
$$;

create or replace function public.lv_now() returns bigint
language sql stable as $$ select (extract(epoch from clock_timestamp()) * 1000)::bigint; $$;

-- ---------- public functions ----------

-- Trainer: create a room, or resume it with the same PIN.
create or replace function public.lv_create(p_code text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g text; r public.lv_rooms%rowtype;
begin
  if p_code is null or p_code !~ '^[A-Z0-9]{4,8}$' or p_pin is null or length(p_pin) < 4 or length(p_pin) > 40 then
    return jsonb_build_object('error', 'bad_input');
  end if;
  delete from public.lv_rooms where created_at < now() - interval '7 days';
  if not exists (select 1 from public.lv_rooms where code = p_code) then
    insert into public.lv_rooms (code, pin_hash) values (p_code, public.lv_hash(p_code, p_pin))
      on conflict (code) do nothing;
  end if;
  g := public.lv_guard(p_code, p_pin);
  if g <> 'ok' then return jsonb_build_object('error', g); end if;
  select * into r from public.lv_rooms where code = p_code;
  return jsonb_build_object('ok', true, 'rev', r.rev, 'now', public.lv_now());
end;
$$;

-- Everyone: read the room state. Send the revision you already have; you get a tiny reply if nothing changed.
create or replace function public.lv_state(p_code text, p_rev integer default -1) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.lv_rooms%rowtype;
begin
  select * into r from public.lv_rooms where code = p_code;
  if not found then return jsonb_build_object('error', 'no_room'); end if;
  if r.rev = p_rev then return jsonb_build_object('same', true, 'rev', r.rev, 'now', public.lv_now()); end if;
  return jsonb_build_object('rev', r.rev, 'state', r.state, 'now', public.lv_now());
end;
$$;

-- Trainer: publish a new room state.
create or replace function public.lv_set(p_code text, p_pin text, p_state jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g text; n integer;
begin
  g := public.lv_guard(p_code, p_pin);
  if g <> 'ok' then return jsonb_build_object('error', g); end if;
  if p_state is null or octet_length(p_state::text) > 200000 then return jsonb_build_object('error', 'bad_input'); end if;
  update public.lv_rooms set state = p_state, rev = rev + 1 where code = p_code returning rev into n;
  return jsonb_build_object('ok', true, 'rev', n, 'now', public.lv_now());
end;
$$;

-- Participant: submit an answer. Only works while the trainer has this slide open (or for the join slide).
create or replace function public.lv_sub(p_code text, p_slide text, p_k text, p_pid text, p_name text, p_v jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare st jsonb; nid bigint; cnt integer;
begin
  if p_slide is null or p_k is null or p_pid is null or p_v is null
     or length(p_slide) > 64 or length(p_k) > 80 or length(p_pid) > 40 or length(coalesce(p_name, '')) > 60
     or octet_length(p_v::text) > 4000 then
    return jsonb_build_object('error', 'bad_input');
  end if;
  select state into st from public.lv_rooms where code = p_code;
  if not found then return jsonb_build_object('error', 'no_room'); end if;
  if p_slide <> '_join' and not (st->>'slide' = p_slide and coalesce((st->>'open')::boolean, false)) then
    return jsonb_build_object('error', 'closed');
  end if;
  select count(*) into cnt from public.lv_rows where room = p_code and slide = p_slide and pid = p_pid;
  if cnt >= 60 then return jsonb_build_object('error', 'limit'); end if;
  insert into public.lv_rows (room, slide, k, pid, name, v) values (p_code, p_slide, p_k, p_pid, p_name, p_v) returning id into nid;
  return jsonb_build_object('ok', true, 'id', nid);
end;
$$;

-- Trainer: read answers newer than p_since.
create or replace function public.lv_rows(p_code text, p_pin text, p_since bigint default 0, p_limit integer default 1000) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g text; out jsonb;
begin
  g := public.lv_guard(p_code, p_pin);
  if g <> 'ok' then return jsonb_build_object('error', g); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 's', slide, 'k', k, 'p', pid, 'n', name, 'v', v,
           't', (extract(epoch from t) * 1000)::bigint) order by id), '[]'::jsonb)
    into out
    from (select * from public.lv_rows where room = p_code and id > coalesce(p_since, 0) order by id limit least(greatest(coalesce(p_limit, 1000), 1), 2000)) x;
  return jsonb_build_object('rows', out, 'now', public.lv_now());
end;
$$;

-- Trainer: hide one entry (adds a hidden marker; the original stays in the table until you purge).
create or replace function public.lv_del(p_code text, p_pin text, p_slide text, p_k text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g text;
begin
  g := public.lv_guard(p_code, p_pin);
  if g <> 'ok' then return jsonb_build_object('error', g); end if;
  insert into public.lv_rows (room, slide, k, pid, name, v) values (p_code, p_slide, p_k, 'host', 'host', '{"_del":1}'::jsonb);
  return jsonb_build_object('ok', true);
end;
$$;

-- Trainer: delete the room and every answer in it. Use this after the session.
create or replace function public.lv_close(p_code text, p_pin text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g text;
begin
  g := public.lv_guard(p_code, p_pin);
  if g <> 'ok' then return jsonb_build_object('error', g); end if;
  delete from public.lv_rooms where code = p_code;
  return jsonb_build_object('ok', true);
end;
$$;

-- ---------- permissions ----------
revoke all on function public.lv_hash(text, text) from public, anon, authenticated;
revoke all on function public.lv_guard(text, text) from public, anon, authenticated;
revoke all on function public.lv_now() from public, anon, authenticated;

revoke all on function public.lv_create(text, text) from public;
revoke all on function public.lv_state(text, integer) from public;
revoke all on function public.lv_set(text, text, jsonb) from public;
revoke all on function public.lv_sub(text, text, text, text, text, jsonb) from public;
revoke all on function public.lv_rows(text, text, bigint, integer) from public;
revoke all on function public.lv_del(text, text, text, text) from public;
revoke all on function public.lv_close(text, text) from public;

grant execute on function public.lv_create(text, text) to anon, authenticated;
grant execute on function public.lv_state(text, integer) to anon, authenticated;
grant execute on function public.lv_set(text, text, jsonb) to anon, authenticated;
grant execute on function public.lv_sub(text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.lv_rows(text, text, bigint, integer) to anon, authenticated;
grant execute on function public.lv_del(text, text, text, text) to anon, authenticated;
grant execute on function public.lv_close(text, text) to anon, authenticated;
