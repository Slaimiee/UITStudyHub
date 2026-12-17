-- One group per explicitly published lesson copy. No FK or join to private libraries.
begin;
create table studyhub_private.shared_lessons (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users on delete cascade,
  title text not null check (length(trim(title)) between 1 and 180),
  body text not null check (length(trim(body)) between 1 and 50000),
  revision integer not null default 1,
  hidden boolean not null default false
);
create index shared_lesson_owner on studyhub_private.shared_lessons(owner);
create table studyhub_private.access_passes (
  id uuid primary key default gen_random_uuid(),
  lesson uuid not null references studyhub_private.shared_lessons on delete cascade,
  token_hash bytea unique,
  member uuid references auth.users on delete cascade,
  access_level text not null check(access_level in ('viewer','editor')),
  expires timestamptz not null,
  check ((member is null) <> (token_hash is null)),
  unique(lesson,member)
);
create index pass_member on studyhub_private.access_passes(member);
create table studyhub_private.edits (
  id uuid primary key default gen_random_uuid(),
  lesson uuid not null references studyhub_private.shared_lessons on delete cascade,
  author uuid not null references auth.users on delete cascade,
  base integer not null,
  body text not null check (length(trim(body)) between 1 and 50000),
  unique(lesson,author)
);
create table studyhub_private.flags (
  id uuid primary key default gen_random_uuid(),
  lesson uuid references studyhub_private.shared_lessons on delete set null,
  reporter uuid references auth.users on delete set null,
  reason text not null check (length(trim(reason)) between 1 and 500),
  created timestamptz not null default now(),
  outcome text check (outcome in ('restored','removed'))
);
create index flag_lesson on studyhub_private.flags(lesson);
alter table studyhub_private.shared_lessons enable row level security;
alter table studyhub_private.access_passes enable row level security;
alter table studyhub_private.edits enable row level security;
alter table studyhub_private.flags enable row level security;
revoke all on studyhub_private.shared_lessons, studyhub_private.access_passes,
  studyhub_private.edits, studyhub_private.flags from public,anon,authenticated,service_role;

-- Security definer with fixed schema resolution. Identity comes only from auth.uid().
create function public.studyhub_groups(action text, params jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  lid uuid := (params->>'id')::uuid;
  item uuid := (params->>'item')::uuid;
  doc studyhub_private.shared_lessons%rowtype;
  pass studyhub_private.access_passes%rowtype;
  proposal studyhub_private.edits%rowtype;
  secret text;
  result jsonb;
  days integer;
begin
  if actor is null then raise exception 'denied'; end if;
  if action = 'publish' then
    insert into studyhub_private.shared_lessons(owner,title,body)
    values(actor,params->>'title',params->>'body') returning id into lid;
    return jsonb_build_object('id',lid);
  elsif action = 'list' then
    select coalesce(jsonb_agg(jsonb_build_object(
      'id',l.id,'title',l.title,'role',case when l.owner=actor then 'owner' else a.access_level end,
      'hidden',l.hidden,'expires',a.expires) order by l.title,l.id),'[]') into result
    from studyhub_private.shared_lessons l
    left join studyhub_private.access_passes a on a.lesson=l.id and a.member=actor and a.expires>now()
    where l.owner=actor or (a.id is not null and not l.hidden);
    return result;
  elsif action = 'join' then
    select lesson into lid from studyhub_private.access_passes
      where token_hash=sha256(convert_to(params->>'code','UTF8'));
  end if;

  -- Serialize moderation, revocation, redemption and approval on the same copy.
  select * into doc from studyhub_private.shared_lessons where id=lid for update;
  if not found then raise exception 'denied'; end if;
  if action='join' then
    if doc.hidden or doc.owner=actor then raise exception 'denied'; end if;
    delete from studyhub_private.access_passes where lesson=lid and member=actor and expires<=clock_timestamp();
    update studyhub_private.access_passes set member=actor,token_hash=null
    where lesson=lid and token_hash=sha256(convert_to(params->>'code','UTF8')) and expires>clock_timestamp();
    if not found then raise exception 'denied'; end if;
    return jsonb_build_object('id',lid);
  end if;
  if doc.owner<>actor then
    select * into pass from studyhub_private.access_passes
    where lesson=lid and member=actor and expires>clock_timestamp();
    if not found or doc.hidden then raise exception 'denied'; end if;
  end if;
  if action='read' then
    result:=jsonb_build_object('id',lid,'title',doc.title,'body',doc.body,'revision',doc.revision,
      'hidden',doc.hidden,'expires',pass.expires,'role',coalesce(pass.access_level,'owner'));
    if doc.owner=actor then
      result:=result||jsonb_build_object(
        'passes',(select coalesce(jsonb_agg(jsonb_build_object('id',id,'role',access_level,
          'expires',expires,'member',member) order by expires),'[]')
          from studyhub_private.access_passes where lesson=lid and expires>now()),
        'edits',(select coalesce(jsonb_agg(to_jsonb(e)-'lesson'),'[]') from studyhub_private.edits e
          where e.lesson=lid and exists(select from studyhub_private.access_passes a
            where a.lesson=lid and a.member=e.author and access_level='editor' and expires>now())),
        'reasons',(select coalesce(jsonb_agg(reason),'[]') from studyhub_private.flags
          where lesson=lid and outcome is null));
    end if;
    return result;
  elsif action='report' and doc.owner<>actor then
    insert into studyhub_private.flags(lesson,reporter,reason) values(lid,actor,params->>'reason');
    update studyhub_private.shared_lessons set hidden=true where id=lid;
  elsif action='propose' and pass.access_level='editor' then
    if (params->>'base')::integer is distinct from doc.revision then raise exception 'conflict'; end if;
    insert into studyhub_private.edits(lesson,author,body,base) values(lid,actor,params->>'body',doc.revision)
    on conflict (lesson,author) do update set body=excluded.body,base=excluded.base,id=gen_random_uuid();
  elsif doc.owner<>actor then raise exception 'denied';
  elsif action='revoke' then
    delete from studyhub_private.access_passes where lesson=lid and id=item returning * into pass;
    if not found then raise exception 'denied'; end if;
    delete from studyhub_private.edits where lesson=lid and author=pass.member;
  elsif action='remove' then
    update studyhub_private.flags set outcome='removed' where lesson=lid and outcome is null;
    delete from studyhub_private.shared_lessons where id=lid;
  elsif action='restore' and doc.hidden then
    update studyhub_private.flags set outcome='restored' where lesson=lid and outcome is null;
    update studyhub_private.shared_lessons set hidden=false where id=lid;
  elsif doc.hidden then raise exception 'denied';
  elsif action='invite' then
    days:=(params->>'days')::integer;
    if days not between 1 and 30 then raise exception 'denied'; end if;
    secret:=gen_random_uuid()::text;
    insert into studyhub_private.access_passes(lesson,token_hash,access_level,expires)
    values(lid,sha256(convert_to(secret,'UTF8')),params->>'role',now()+make_interval(days=>days));
    return jsonb_build_object('code',secret);
  elsif action in ('approve','reject') then
    delete from studyhub_private.edits where lesson=lid and id=item returning * into proposal;
    if not found then raise exception 'conflict'; end if;
    if action='approve' then
      if proposal.base<>doc.revision or not exists(select from studyhub_private.access_passes
        where lesson=lid and member=proposal.author and access_level='editor' and expires>clock_timestamp())
      then raise exception 'conflict'; end if;
      update studyhub_private.shared_lessons set body=proposal.body,revision=revision+1 where id=lid;
    end if;
  else raise exception 'denied';
  end if;
  return '{}'::jsonb;
end
$$;
revoke all on function public.studyhub_groups(text,jsonb) from public,anon;
grant execute on function public.studyhub_groups(text,jsonb) to authenticated;
commit;
