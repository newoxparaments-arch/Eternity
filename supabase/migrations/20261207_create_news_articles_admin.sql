-- Notícias públicas da ETERNITY, gerenciadas por administradores ativos.
create table if not exists public.news_articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, title text not null, summary text not null default '', body text not null,
  category text not null default 'Comunidade', cover_url text, published boolean not null default false,
  published_at timestamptz, display_order integer not null default 100,
  author_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint news_articles_slug_format check (slug ~ '^[a-z0-9-]{3,100}$'),
  constraint news_articles_title_len check (char_length(btrim(title)) between 3 and 160),
  constraint news_articles_summary_len check (char_length(summary) <= 500),
  constraint news_articles_body_len check (char_length(btrim(body)) between 1 and 12000),
  constraint news_articles_category_len check (char_length(btrim(category)) between 2 and 40)
);
create index if not exists news_articles_public_order_idx on public.news_articles (published, display_order, published_at desc, created_at desc);
create index if not exists news_articles_updated_idx on public.news_articles (updated_at desc);
alter table public.news_articles enable row level security; alter table public.news_articles force row level security;
revoke all on public.news_articles from anon, authenticated; grant select on public.news_articles to anon, authenticated; grant insert, update, delete on public.news_articles to authenticated;
drop policy if exists "public can read published news" on public.news_articles;
create policy "public can read published news" on public.news_articles for select to anon, authenticated using (published = true or public.is_active_admin());
drop policy if exists "active admins can insert news" on public.news_articles;
create policy "active admins can insert news" on public.news_articles for insert to authenticated with check (public.is_active_admin() and author_user_id = auth.uid());
drop policy if exists "active admins can update news" on public.news_articles;
create policy "active admins can update news" on public.news_articles for update to authenticated using (public.is_active_admin()) with check (public.is_active_admin());
drop policy if exists "active admins can delete news" on public.news_articles;
create policy "active admins can delete news" on public.news_articles for delete to authenticated using (public.is_active_admin());
