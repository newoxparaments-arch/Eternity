-- Leitura autenticada do bucket privado do fórum para geração de URLs assinadas.
drop policy if exists "forum users can read forum attachments" on storage.objects;
create policy "forum users can read forum attachments" on storage.objects
  for select to authenticated
  using (bucket_id = 'forum-attachments');
