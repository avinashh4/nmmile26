-- Final awards: after marking, a council's directors choose who gets each award and confirm.
-- Run once, after marks.sql. Only adds to it: marks are never touched, nothing is ever
-- deleted, and pages opened before this ran keep working.

create table marks.award (
  council text not null references marks.council (slug),
  award text not null check (award in ('total', 'speech', 'research', 'initiative')),
  rep uuid references marks.rep (id), -- null: nobody chosen
  person uuid not null references marks.person (id),
  at timestamptz not null default now(),
  primary key (council, award)
);

-- locked true means the council's awards are confirmed. Unlocking sets it to false.
create table marks.award_final (
  council text primary key references marks.council (slug),
  locked boolean not null default true,
  person uuid not null references marks.person (id),
  at timestamptz not null default now()
);

alter table marks.award enable row level security;
alter table marks.award_final enable row level security;

-- every choice and confirmation for one council, or for all of them when slug is null
create function marks.awards_json(slug text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'awards', coalesce((
      select jsonb_agg(jsonb_build_object('council', a.council, 'award', a.award, 'rep', a.rep, 'person', a.person))
      from marks.award a where a.rep is not null and (slug is null or a.council = slug)), '[]'),
    'finals', coalesce((
      select jsonb_agg(jsonb_build_object('council', f.council, 'person', f.person, 'at', (extract(epoch from f.at) * 1000)::bigint))
      from marks.award_final f where f.locked and (slug is null or f.council = slug)), '[]'))
$$;

create or replace function public.marks_load(token text) returns jsonb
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
  ) || marks.awards_json(case when me.role = 'organiser' then null else me.council end);
end $$;

-- The director's council, locked so that two directors choosing or confirming at once take turns.
create function marks.award_council(me marks.person) returns text
language plpgsql volatile set search_path = '' as $$
begin
  if me.role <> 'director' then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  perform 1 from marks.council c where c.slug = me.council for update;
  return me.council;
end $$;

-- Choose who gets one award, or nobody (rep_id null). Refused once the council has confirmed.
create function public.marks_pick_award(token text, award_key text, rep_id uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me marks.person := marks.whoami(token);
  mine text := marks.award_council(me);
begin
  if exists (select 1 from marks.award_final f where f.council = mine and f.locked) then
    raise exception 'already_final' using errcode = 'P0001';
  end if;
  if award_key is null or award_key not in ('total', 'speech', 'research', 'initiative') then
    raise exception 'bad_request' using errcode = 'P0001';
  end if;
  if rep_id is not null and not exists (select 1 from marks.rep r where r.id = rep_id and r.council = mine and r.active) then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;
  insert into marks.award as a (council, award, rep, person) values (mine, award_key, rep_id, me.id)
  on conflict (council, award) do update set rep = excluded.rep, person = excluded.person, at = now();
  return marks.awards_json(mine);
end $$;

-- Confirm the four winners. picks is what the director had on screen, {"total": rep id, ...}:
-- if a co-director changed one a moment ago, this is refused instead of confirming something unseen.
create function public.marks_confirm_awards(token text, picks jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me marks.person := marks.whoami(token);
  mine text := marks.award_council(me);
  chosen jsonb;
begin
  select coalesce(jsonb_object_agg(a.award, a.rep), '{}') into chosen
  from marks.award a join marks.rep r on r.id = a.rep and r.active where a.council = mine;
  if chosen is distinct from picks then
    raise exception 'awards_changed' using errcode = 'P0001';
  end if;
  if (select count(*) from jsonb_object_keys(chosen)) <> 4 then
    raise exception 'awards_missing' using errcode = 'P0001';
  end if;
  insert into marks.award_final (council, person) values (mine, me.id)
  on conflict (council) do update set locked = true, person = excluded.person, at = now() where not marks.award_final.locked;
  return marks.awards_json(mine);
end $$;

-- Unlock a confirmed council so its directors can change a winner.
create function public.marks_reopen_awards(token text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  me marks.person := marks.whoami(token);
  mine text := marks.award_council(me);
begin
  update marks.award_final f set locked = false, person = me.id, at = now() where f.council = mine and f.locked;
  return marks.awards_json(mine);
end $$;

-- ─── permissions ───
revoke all on marks.award, marks.award_final from public, anon, authenticated;
revoke all on function marks.awards_json(text), marks.award_council(marks.person) from public, anon, authenticated;
revoke all on function public.marks_pick_award(text, text, uuid), public.marks_confirm_awards(text, jsonb), public.marks_reopen_awards(text) from public, anon, authenticated;
grant execute on function public.marks_pick_award(text, text, uuid), public.marks_confirm_awards(text, jsonb), public.marks_reopen_awards(text) to anon;
