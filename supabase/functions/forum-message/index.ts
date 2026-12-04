import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const text = (value: unknown, max: number) => String(value ?? '').trim().slice(0, max)
const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

function clientIp(req: Request): string | null {
  const value = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')
  if (!value) return null
  return value.split(',')[0].trim() || null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405)
  try {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim()
    if (!token) return json({ error: 'Sessão necessária' }, 401)
    const base = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!base || !serviceKey) return json({ error: 'Serviço indisponível' }, 503)
    const service = createClient(base, serviceKey)
    const { data: auth, error: authError } = await service.auth.getUser(token)
    if (authError || !auth.user) return json({ error: 'Sessão inválida' }, 401)
    const body = await req.json()
    const roomId = text(body.room_id, 80)
    const message = text(body.body, 2000)
    const attachments = Array.isArray(body.attachments) ? body.attachments.slice(0, 4) : []
    if (!/^[0-9a-f-]{36}$/i.test(roomId) || message.length < 1 || message.length > 2000) return json({ error: 'Mensagem inválida' }, 400)
    let totalBytes = 0
    for (const item of attachments) {
      const mime = String(item?.mime_type || '')
      const size = Number(item?.size_bytes)
      const path = String(item?.path || '')
      if (!allowed.has(mime) || !Number.isInteger(size) || size < 1 || size > 8388608 || !path.startsWith(`${auth.user.id}/`)) return json({ error: 'Anexo inválido.' }, 400)
      totalBytes += size
    }
    if (totalBytes > 20971520) return json({ error: 'O total das imagens não pode ultrapassar 20 MB.' }, 400)
    const room = await service.from('forum_rooms').select('id').eq('id', roomId).eq('is_public', true).maybeSingle()
    if (room.error) throw room.error
    if (!room.data) return json({ error: 'Sala indisponível' }, 404)
    const inserted = await service.from('forum_messages').insert({ room_id: roomId, user_id: auth.user.id, body: message }).select('id').single()
    if (inserted.error) throw inserted.error
    const id = inserted.data.id
    const ip = clientIp(req)
    if (!ip) { await service.from('forum_messages').delete().eq('id', id); return json({ error: 'Não foi possível registrar a origem da mensagem' }, 400) }
    const audit = await service.from('forum_message_security').insert({ message_id: id, user_id: auth.user.id, client_ip: ip, user_agent: text(req.headers.get('user-agent'), 500) || null })
    if (audit.error) { await service.from('forum_messages').delete().eq('id', id); throw audit.error }
    if (attachments.length) {
      const rows = attachments.map((item: Record<string, unknown>) => ({ message_id: id, user_id: auth.user.id, storage_path: String(item.path), mime_type: String(item.mime_type), size_bytes: Number(item.size_bytes), width: Number.isInteger(item.width) ? Number(item.width) : null, height: Number.isInteger(item.height) ? Number(item.height) : null }))
      const saved = await service.from('forum_message_attachments').insert(rows)
      if (saved.error) { await service.from('forum_messages').delete().eq('id', id); throw saved.error }
    }
    return json({ ok: true, id }, 201)
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Erro interno' }, 500)
  }
})
