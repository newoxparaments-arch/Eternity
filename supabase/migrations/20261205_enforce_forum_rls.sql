-- Defesa em profundidade: as tabelas do Fórum sempre obedecem às policies RLS.
alter table public.forum_profiles enable row level security;
alter table public.forum_profiles force row level security;
alter table public.forum_rooms enable row level security;
alter table public.forum_rooms force row level security;
alter table public.forum_messages enable row level security;
alter table public.forum_messages force row level security;
alter table public.forum_message_attachments enable row level security;
alter table public.forum_message_attachments force row level security;
