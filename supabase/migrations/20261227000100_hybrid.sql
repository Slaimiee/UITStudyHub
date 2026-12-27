begin;

-- An installation can acquire fresh login sessions. A revoked session cannot
-- be rebound to a new installation by merely replacing the client-supplied ID.
create table studyhub_private.hybrid_devices (
 owner_id uuid not null references auth.users(id) on delete cascade,
 device_id uuid not null,
 label text not null check (length(label) between 1 and 80),
 seen_at timestamptz not null default now(),
 revoked_at timestamptz,
 primary key(owner_id, device_id)
);
create table studyhub_private.hybrid_sessions (
 owner_id uuid not null, device_id uuid not null, session_id uuid not null,
 primary key(owner_id,session_id),
 foreign key(owner_id,device_id) references studyhub_private.hybrid_devices(owner_id,device_id) on delete cascade
);
-- The encrypted catalog and content are immutable in R2. Each successful
-- publication atomically appends a new catalog pointer for this owner.
create table studyhub_private.hybrid_revisions (
 owner_id uuid not null, device_id uuid not null, revision bigint not null check(revision>0),
 digest text not null check(digest ~ '^[0-9a-f]{64}$'),
 created_at timestamptz not null default now(),
 primary key(owner_id,revision),
 foreign key(owner_id,device_id) references studyhub_private.hybrid_devices(owner_id,device_id) on delete cascade
);
alter table studyhub_private.hybrid_devices enable row level security;
alter table studyhub_private.hybrid_sessions enable row level security;
alter table studyhub_private.hybrid_revisions enable row level security;
revoke all on studyhub_private.hybrid_devices, studyhub_private.hybrid_sessions, studyhub_private.hybrid_revisions from public,anon,authenticated,service_role;

create function public.studyhub_hybrid(p_owner uuid,p_session uuid,p_device uuid,p_action text,p_payload jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 bound uuid;
 rev bigint;
 head text;
begin
 -- One grant row per owner also serializes enrollment, revocation and CAS.
 perform 1 from studyhub_private.owner where user_id=p_owner for update;
 if not found or p_session is null or p_device is null then raise insufficient_privilege; end if;
 select device_id into bound from studyhub_private.hybrid_sessions where owner_id=p_owner and session_id=p_session;
 if p_action='enroll' and bound is null then
   insert into studyhub_private.hybrid_devices(owner_id,device_id,label)
    values(p_owner,p_device,trim(p_payload->>'label')) on conflict do nothing;
   insert into studyhub_private.hybrid_sessions values(p_owner,p_device,p_session);
   bound:=p_device;
 end if;
 if bound is distinct from p_device or not exists(
    select 1 from studyhub_private.hybrid_devices where owner_id=p_owner and device_id=p_device and revoked_at is null
 ) then raise insufficient_privilege; end if;
 if p_action='authorize' then return '{"ok":true}'::jsonb; end if;
 if p_action='revoke' then
   update studyhub_private.hybrid_devices set revoked_at=now() where owner_id=p_owner
     and device_id=(p_payload->>'device')::uuid and device_id<>p_device and revoked_at is null;
   if not found then raise insufficient_privilege; end if;
 end if;
 select revision,digest into rev,head from studyhub_private.hybrid_revisions
   where owner_id=p_owner order by revision desc limit 1;
 rev:=coalesce(rev,0);
 if p_action='publish' then
   if (p_payload->>'expected')::bigint is distinct from rev then return '{"conflict":true}'::jsonb; end if;
   head:=p_payload->>'digest';
   rev:=rev+1;
   insert into studyhub_private.hybrid_revisions(owner_id,device_id,revision,digest)
   values(p_owner,p_device,rev,head);
 elsif p_action not in ('enroll','status','revoke') then raise invalid_parameter_value; end if;
 update studyhub_private.hybrid_devices set seen_at=now() where owner_id=p_owner and device_id=p_device;
 return jsonb_build_object('owner',p_owner,'revision',rev,'digest',head,
  'devices',(select jsonb_agg(jsonb_build_object('id',device_id,'label',label,'lastSeen',seen_at,'revoked',revoked_at is not null) order by seen_at desc)
     from studyhub_private.hybrid_devices where owner_id=p_owner),
  'history',coalesce((select jsonb_agg(item) from (select jsonb_build_object('revision',revision,'digest',digest,'created',created_at,'device',device_id) item
   from studyhub_private.hybrid_revisions where owner_id=p_owner order by revision desc limit 30) recent),'[]'::jsonb)
 );
end
$$;
revoke all on function public.studyhub_hybrid(uuid,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.studyhub_hybrid(uuid,uuid,uuid,text,jsonb) to service_role;
commit;
