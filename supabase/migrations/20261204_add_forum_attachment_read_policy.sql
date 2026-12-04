-- Permite gerar URLs assinadas apenas para imagens vinculadas a mensagens de salas públicas.
drop policy if exists "forum users can read forum attachments" on storage.objects;
create policy "forum users can read forum attachments" on storage.objects
  for select to authenticated using (
    bucket_id = 'forum-attachments'
    and exists (
      select 1
      from public.forum_message_attachments a
      join public.forum_messages m on m.id = a.message_id
      join public.forum_rooms r on r.id = m.room_id
      where a.storage_path = name and r.is_public = true
    )
  );
