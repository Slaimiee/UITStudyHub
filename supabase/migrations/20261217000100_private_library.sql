-- Up only. To disable sync, revoke RPC execution and keep the table for recovery.
begin;

create schema studyhub_private;
revoke all on schema studyhub_private from public, anon, authenticated;
grant usage on schema studyhub_private to service_role;

create table studyhub_private.library (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision between 1 and 9007199254740991),
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object'
    and snapshot ?& array['version','courses','notes','docs']
    and jsonb_typeof(snapshot->'docs') = 'array'
  )
);
alter table studyhub_private.library enable row level security;
revoke all on studyhub_private.library from public, anon, authenticated, service_role;
grant select, insert, update (revision, snapshot) on studyhub_private.library to service_role;
create policy worker_library on studyhub_private.library to service_role
  using (true) with check (true);

-- The Worker supplies the authenticated owner's UUID, never a client-supplied owner.
create function public.studyhub_read(p_owner uuid) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('revision', revision, 'data', snapshot)
       from studyhub_private.library where owner_id = p_owner),
    jsonb_build_object('revision', 0, 'data', null)
  )
$$;

create function public.studyhub_save(p_owner uuid, p_expected bigint, p_data jsonb)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
  next_revision bigint;
begin
  -- Separate creation from updates. A stale client must never recreate a deleted row.
  if p_expected = 0 then
    insert into studyhub_private.library(owner_id, revision, snapshot)
    values (p_owner, 1, p_data)
    on conflict (owner_id) do nothing
    returning revision into next_revision;
  else
    update studyhub_private.library
       set revision = revision + 1, snapshot = p_data
     where owner_id = p_owner and revision = p_expected
    returning revision into next_revision;
  end if;
  return jsonb_build_object('revision', next_revision);
end
$$;

revoke all on function public.studyhub_read(uuid) from public, anon, authenticated;
revoke all on function public.studyhub_save(uuid, bigint, jsonb) from public, anon, authenticated;
grant execute on function public.studyhub_read(uuid) to service_role;
grant execute on function public.studyhub_save(uuid, bigint, jsonb) to service_role;

commit;
