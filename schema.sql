create table if not exists public.memories (
 id uuid primary key default gen_random_uuid(),
 title text not null default 'Bir güzel anı',
 content text,
 memory_date date not null default current_date,
 media_url text,
 media_type text,
 created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now()
);
alter table public.memories enable row level security;
drop policy if exists "signed users read memories" on public.memories;
drop policy if exists "signed users add memories" on public.memories;
drop policy if exists "signed users edit memories" on public.memories;
drop policy if exists "signed users delete memories" on public.memories;
create policy "signed users read memories" on public.memories for select to authenticated using (true);
create policy "signed users add memories" on public.memories for insert to authenticated with check (true);
create policy "signed users edit memories" on public.memories for update to authenticated using (true) with check (true);
create policy "signed users delete memories" on public.memories for delete to authenticated using (true);
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('memory-media','memory-media',true,52428800,array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime'])
on conflict (id) do update set public=true;
drop policy if exists "signed users upload memory media" on storage.objects;
drop policy if exists "signed users view memory media" on storage.objects;
drop policy if exists "signed users delete memory media" on storage.objects;
create policy "signed users upload memory media" on storage.objects for insert to authenticated with check (bucket_id='memory-media');
create policy "signed users view memory media" on storage.objects for select to authenticated using (bucket_id='memory-media');
create policy "signed users delete memory media" on storage.objects for delete to authenticated using (bucket_id='memory-media');
alter publication supabase_realtime add table public.memories;