import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif'])

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Método não permitido' }, 405)
  try {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim()
    const base = Deno.env.get('SUPABASE_URL')
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!token || !base || !serviceKey) return json({ error: 'Sessão necessária' }, 401)
    const service = createClient(base, serviceKey)
    const { data: auth, error: authError } = await service.auth.getUser(token)
    if (authError || !auth.user) return json({ error: 'Sessão inválida' }, 401)
    const body = await req.json()
    const mime = String(body.mime_type || '')
    const size = Number(body.size_bytes)
    const name = String(body.file_name || 'imagem').replace(/[^a-z0-9._-]/gi, '_').slice(0, 100)
    if (!allowed.has(mime) || !Number.isInteger(size) || size < 1 || size > 8388608) return json({ error: 'Imagem inválida: use JPG, PNG, WEBP ou GIF de até 8 MB.' }, 400)
    const path = `${auth.user.id}/${crypto.randomUUID()}-${name}`
    const signed = await service.storage.from('forum-attachments').createSignedUploadUrl(path)
    if (signed.error || !signed.data) return json({ error: 'Não foi possível preparar o upload.' }, 500)
    return json({ path, token: signed.data.token, mime_type: mime, size_bytes: size })
  } catch (_) {
    return json({ error: 'Erro interno ao preparar a imagem.' }, 500)
  }
})
