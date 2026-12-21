begin;

-- A single explicitly approved identity. Deletion locks access again.
create table studyhub_private.owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users(id) on delete cascade
);
alter table studyhub_private.owner enable row level security;
revoke all on studyhub_private.owner from public, anon, authenticated, service_role;

create function public.studyhub_provision_owner(p_owner uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  insert into studyhub_private.owner(user_id)
    select id from auth.users where id = p_owner and email_confirmed_at is not null
    on conflict (singleton) do nothing;
  if not exists (select from studyhub_private.owner where user_id = p_owner) then
    raise insufficient_privilege using message = 'denied';
  end if;
  return true;
end
$$;
revoke all on function public.studyhub_provision_owner(uuid) from public, anon, authenticated;
grant execute on function public.studyhub_provision_owner(uuid) to service_role;

create function public.studyhub_is_owner() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select from studyhub_private.owner where user_id = auth.uid())
$$;
revoke all on function public.studyhub_is_owner() from public, anon, service_role;
grant execute on function public.studyhub_is_owner() to authenticated;

-- Preserve existing data and RPC signatures. Only the checked wrappers may
-- invoke old implementations, even if a role has USAGE on the private schema.
alter function public.studyhub_groups(text,jsonb) set schema studyhub_private;
alter function public.studyhub_read(uuid) set schema studyhub_private;
alter function public.studyhub_save(uuid,bigint,jsonb) set schema studyhub_private;
revoke all on function studyhub_private.studyhub_groups(text,jsonb),
  studyhub_private.studyhub_read(uuid), studyhub_private.studyhub_save(uuid,bigint,jsonb)
  from public, anon, authenticated, service_role;
revoke all on studyhub_private.library from service_role;
drop policy worker_library on studyhub_private.library;

create function public.studyhub_groups(action text, params jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.studyhub_is_owner() then
    raise insufficient_privilege using message = 'denied';
  end if;
  return studyhub_private.studyhub_groups(action, params);
end
$$;
revoke all on function public.studyhub_groups(text,jsonb) from public, anon, service_role;
grant execute on function public.studyhub_groups(text,jsonb) to authenticated;

create function public.studyhub_read(p_owner uuid) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select from studyhub_private.owner where user_id = p_owner) then
    raise insufficient_privilege using message = 'denied';
  end if;
  return studyhub_private.studyhub_read(p_owner);
end
$$;
create function public.studyhub_save(p_owner uuid, p_expected bigint, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select from studyhub_private.owner where user_id = p_owner) then
    raise insufficient_privilege using message = 'denied';
  end if;
  return studyhub_private.studyhub_save(p_owner, p_expected, p_data);
end
$$;
revoke all on function public.studyhub_read(uuid), public.studyhub_save(uuid,bigint,jsonb)
  from public, anon, authenticated;
grant execute on function public.studyhub_read(uuid), public.studyhub_save(uuid,bigint,jsonb)
  to service_role;
commit;
