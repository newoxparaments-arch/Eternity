import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const ownerEmail = 'limaoliveira825@gmail.com'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405)
  try {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim()
    const base = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!token || !base || !serviceKey) return json({ error: 'Sessão administrativa necessária' }, 401)
    const service = createClient(base, serviceKey)
    const { data: auth, error: authError } = await service.auth.getUser(token)
    if (authError || !auth.user) return json({ error: 'Sessão inválida' }, 401)
    const isOwner = String(auth.user.email || '').toLowerCase() === ownerEmail
    if (!isOwner) {
      const { data: admin, error: adminError } = await service.from('admin_profiles').select('user_id').eq('user_id', auth.user.id).eq('active', true).maybeSingle()
      if (adminError || !admin) return json({ error: 'Apenas administradores ativos podem apagar as mídias.' }, 403)
    }
    const body = await req.json().catch(() => ({}))
    if (body?.action !== 'delete_all') return json({ error: 'Ação não permitida.' }, 400)
    let removed = 0
    let offset = 0
    while (true) {
      const page = await service.from('forum_message_attachments').select('id,storage_path').order('id', { ascending: true }).range(offset, offset + 199)
      if (page.error) throw page.error
      const rows = page.data || []
      if (!rows.length) break
      const paths = rows.map(row => row.storage_path).filter(Boolean)
      for (let i = 0; i < paths.length; i += 100) {
        const result = await service.storage.from('forum-attachments').remove(paths.slice(i, i + 100))
        if (result.error) throw result.error
      }
      const ids = rows.map(row => row.id)
      const deleted = await service.from('forum_message_attachments').delete().in('id', ids)
      if (deleted.error) throw deleted.error
      removed += rows.length
      if (rows.length < 200) break
      offset += rows.length
    }
    return json({ ok: true, removed })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Não foi possível apagar as mídias.' }, 500)
  }
})
