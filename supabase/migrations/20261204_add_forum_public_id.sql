alter table public.forum_profiles add column if not exists public_id text;
update public.forum_profiles set public_id = 'ETN-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)) where public_id is null;
alter table public.forum_profiles alter column public_id set default ('ETN-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)));
alter table public.forum_profiles alter column public_id set not null;
alter table public.forum_profiles drop constraint if exists forum_profiles_public_id_format;
alter table public.forum_profiles add constraint forum_profiles_public_id_format check (public_id ~ '^ETN-[A-F0-9]{8}$');
create unique index if not exists forum_profiles_public_id_idx on public.forum_profiles (public_id);
comment on column public.forum_profiles.public_id is 'Identificador público do fórum; não é o UUID interno do Supabase Auth.';
