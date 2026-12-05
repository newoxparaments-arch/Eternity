-- Avatar público escolhido pelo próprio usuário do Fórum.
alter table public.forum_profiles
  add column if not exists avatar_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'forum-avatars',
  'forum-avatars',
  true,
  2097152,
  array['image/jpeg','image/png','image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "forum avatars are publicly readable" on storage.objects;
create policy "forum avatars are publicly readable"
  on storage.objects for select to public
  using (bucket_id = 'forum-avatars');

drop policy if exists "forum users can upload own avatar" on storage.objects;
create policy "forum users can upload own avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'forum-avatars'
    and name like auth.uid()::text || '/%'
  );

drop policy if exists "forum users can update own avatar" on storage.objects;
create policy "forum users can update own avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'forum-avatars'
    and name like auth.uid()::text || '/%'
  )
  with check (
    bucket_id = 'forum-avatars'
    and name like auth.uid()::text || '/%'
  );

drop policy if exists "forum users can delete own avatar" on storage.objects;
create policy "forum users can delete own avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'forum-avatars'
    and name like auth.uid()::text || '/%'
  );
