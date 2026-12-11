-- Directors' marking system.
-- Every table lives in the private "marks" schema, which the web API cannot reach.
-- The only way in is the marks_* functions at the bottom: each one takes a session
-- token, works out who it belongs to, and refuses anything outside that person's council.

create schema if not exists marks;
revoke all on schema marks from public;

create table marks.council (
  slug text primary key,
  sort int not null
);

create table marks.person (
  id uuid primary key default gen_random_uuid(),
  role text not null check (role in ('director', 'organiser')),
  name text not null,
  council text references marks.council (slug),
  code_hash bytea unique,
  code_set_at timestamptz,
  check ((role = 'director') = (council is not null))
);

create table marks.session (
  token_hash bytea primary key,
  person uuid not null references marks.person (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days'
);
create index on marks.session (person);

create table marks.rep (
  id uuid primary key default gen_random_uuid(),
  council text not null references marks.council (slug),
  n int not null,
  name text not null check (length(name) between 1 and 120),
  allocation text not null default '' check (length(allocation) <= 160),
  active boolean not null default true
);
create index on marks.rep (council, n);

-- One row per representative per director, so two directors never overwrite each other.
-- stamps holds the time each field was last edited, so a late save from a phone that was
-- offline cannot undo something newer.
create table marks.mark (
  rep uuid not null references marks.rep (id) on delete cascade,
  person uuid not null references marks.person (id) on delete cascade,
  leadership smallint check (leadership between 1 and 10),
  speech smallint check (speech between 1 and 10),
  research smallint check (research between 1 and 10),
  initiative smallint check (initiative between 1 and 10),
  note text not null default '' check (length(note) <= 4000),
  stamps jsonb not null default '{}',
  primary key (rep, person)
);
create index on marks.mark (person);

alter table marks.council enable row level security;
alter table marks.person enable row level security;
alter table marks.session enable row level security;
alter table marks.rep enable row level security;
alter table marks.mark enable row level security;

-- ─── helpers (private) ───

create function marks.hash(t text) returns bytea
language sql immutable set search_path = '' as
$$ select pg_catalog.sha256(pg_catalog.convert_to(t, 'UTF8')) $$;

-- codes ignore case, spaces and dashes, and forgive O for 0 and I or L for 1
create function marks.clean_code(t text) returns text
language sql immutable set search_path = '' as
$$ select translate(regexp_replace(upper(coalesce(t, '')), '[^A-Z0-9]', '', 'g'), 'OIL', '011') $$;

create function marks.random_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  abc constant text := '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  b bytea := pg_catalog.sha256(pg_catalog.convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8'));
  s text := '';
begin
  for i in 0..7 loop
    s := s || substr(abc, (get_byte(b, i) % 32) + 1, 1);
  end loop;
  return s;
end $$;

create function marks.whoami(token text) returns marks.person
language plpgsql stable set search_path = '' as $$
declare p marks.person;
begin
  select x.* into p from marks.session s join marks.person x on x.id = s.person
  where s.token_hash = marks.hash(coalesce(token, '')) and s.expires_at > now();
  if p.id is null then
    raise exception 'signed_out' using errcode = 'P0001';
  end if;
  return p;
end $$;

-- ─── what the site can call ───

-- Codes carry 40 random bits, so guessing is hopeless. There is deliberately no lockout:
-- the whole venue shares one address, and a prankster could lock every director out.
create function public.marks_sign_in(code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  p marks.person;
  t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  select * into p from marks.person where code_hash = marks.hash(marks.clean_code(code));
  if p.id is null then
    raise exception 'wrong_code' using errcode = 'P0001';
  end if;
  insert into marks.session (token_hash, person) values (marks.hash(t), p.id);
  return jsonb_build_object('token', t, 'id', p.id);
end $$;

create function public.marks_sign_out(token text) returns void
language sql volatile security definer set search_path = '' as
$$ delete from marks.session where token_hash = marks.hash(token) $$;

create function public.marks_load(token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare me marks.person := marks.whoami(token);
begin
  return jsonb_build_object(
    'now', (extract(epoch from clock_timestamp()) * 1000)::bigint,
    'me', jsonb_build_object('id', me.id, 'name', me.name, 'role', me.role, 'council', me.council),
    'people', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'council', p.council, 'role', p.role, 'hasCode', p.code_hash is not null)
                       order by c.sort nulls first, p.name)
      from marks.person p left join marks.council c on c.slug = p.council
      where me.role = 'organiser' or p.council = me.council), '[]'),
    'reps', coalesce((
      select jsonb_agg(jsonb_build_object('id', r.id, 'council', r.council, 'n', r.n, 'name', r.name, 'allocation', r.allocation, 'active', r.active)
                       order by c.sort, r.n)
      from marks.rep r join marks.council c on c.slug = r.council
      where me.role = 'organiser' or r.council = me.council), '[]'),
    'marks', coalesce((
      select jsonb_agg(jsonb_build_object('rep', m.rep, 'person', m.person, 'leadership', m.leadership, 'speech', m.speech,
                                          'research', m.research, 'initiative', m.initiative, 'note', m.note))
      from marks.mark m join marks.rep r on r.id = m.rep
      where me.role = 'organiser' or r.council = me.council), '[]')
  );
end $$;

-- edits: [{"rep": uuid, "field": "speech", "value": 7, "at": ms}, ...]
-- A director can only write their own marks, and only for their own council.
create function public.marks_save(token text, edits jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me marks.person := marks.whoami(token);
  e jsonb;
  f text;
  r uuid;
  stamp bigint;
  ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  saved int := 0;
begin
  if me.role <> 'director' then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  if jsonb_typeof(edits) <> 'array' or jsonb_array_length(edits) > 500 then
    raise exception 'bad_request' using errcode = 'P0001';
  end if;
  -- sorted, so two devices saving at once always lock rows in the same order
  for e in select x from jsonb_array_elements(edits) x order by x ->> 'rep' loop
    f := e ->> 'field';
    r := (e ->> 'rep')::uuid;
    if f not in ('leadership', 'speech', 'research', 'initiative', 'note') or f is null then
      raise exception 'bad_request' using errcode = 'P0001';
    end if;
    if not exists (select 1 from marks.rep where id = r and council = me.council) then
      raise exception 'not_allowed' using errcode = 'P0001';
    end if;
    stamp := least(coalesce((e ->> 'at')::bigint, ms), ms);
    insert into marks.mark (rep, person) values (r, me.id) on conflict do nothing;
    if f = 'note' then
      update marks.mark set note = left(coalesce(e ->> 'value', ''), 4000), stamps = stamps || jsonb_build_object(f, stamp)
      where rep = r and person = me.id and coalesce((stamps ->> f)::bigint, 0) <= stamp;
    else
      execute format(
        'update marks.mark set %I = $1, stamps = stamps || jsonb_build_object($2, $3)
         where rep = $4 and person = $5 and coalesce((stamps ->> $2)::bigint, 0) <= $3', f)
      using (e ->> 'value')::smallint, f, stamp, r, me.id;
    end if;
    saved := saved + 1;
  end loop;
  return jsonb_build_object('saved', saved);
end $$;

-- Add a representative (rep_id null) or correct one. Directors: own council only.
create function public.marks_edit_rep(token text, rep_id uuid, council_slug text, rep_name text, rep_allocation text, rep_active boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  me marks.person := marks.whoami(token);
  slug text := coalesce((select council from marks.rep where id = rep_id), council_slug);
begin
  if me.role = 'director' and slug is distinct from me.council then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  if length(trim(coalesce(rep_name, ''))) = 0 then
    raise exception 'name_needed' using errcode = 'P0001';
  end if;
  if rep_id is null then
    -- lock the council so two people adding at once get different numbers
    perform 1 from marks.council where marks.council.slug = marks_edit_rep.council_slug for update;
    insert into marks.rep (council, n, name, allocation, active)
    values (slug, coalesce((select max(n) from marks.rep where council = slug), 0) + 1,
            left(trim(rep_name), 120), left(trim(coalesce(rep_allocation, '')), 160), true);
  else
    update marks.rep set name = left(trim(rep_name), 120), allocation = left(trim(coalesce(rep_allocation, '')), 160),
                         active = coalesce(rep_active, true)
    where id = rep_id;
  end if;
end $$;

-- Organisers only. Returns a fresh code once; the old one stops working and that person is signed out.
create function public.marks_new_code(token text, person_id uuid) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  me marks.person := marks.whoami(token);
  code text := marks.random_code();
begin
  if me.role <> 'organiser' then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  update marks.person set code_hash = marks.hash(code), code_set_at = now() where id = person_id;
  if not found then
    raise exception 'bad_request' using errcode = 'P0001';
  end if;
  delete from marks.session where person = person_id and token_hash <> marks.hash(token);
  return substr(code, 1, 4) || '-' || substr(code, 5, 4);
end $$;

-- ─── permissions ───
revoke all on all tables in schema marks from public, anon, authenticated;
revoke all on all functions in schema marks from public, anon, authenticated;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'marks\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to anon', f);
  end loop;
end $$;
