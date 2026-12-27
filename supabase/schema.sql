create table rooms(code text primary key,state jsonb not null,version int not null default 0,updated timestamptz default now());
create table messages(id bigint generated always as identity primary key,room text references rooms on delete cascade,uid uuid not null,name text not null,text text,gif text,at timestamptz default now());
alter table rooms enable row level security;
alter table messages enable row level security;
-- Members can read. No write policies, so only the Edge Function can write.
create policy read_room on rooms for select to authenticated using (state->'players' @> jsonb_build_array(jsonb_build_object('uid',auth.uid())));
create policy read_chat on messages for select to authenticated using (exists(select 1 from rooms r where r.code=room));
alter publication supabase_realtime add table rooms, messages;
-- Room cleanup: enable the pg_cron extension first
select cron.schedule('ludo-clean','0 * * * *',$$delete from rooms where updated < now() - interval '24 hours'$$);
