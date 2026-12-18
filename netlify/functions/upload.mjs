import { isAdmin } from '../../admin.mjs';
import supabase from './utils/db-client.mjs';
import { jsonResponse, preflightResponse, errorResponse } from './utils/http.mjs';

const MAX_BODY_BYTES = 6 * 1024 * 1024;

export default async function handler(req) {
  if (req.method === 'OPTIONS') return preflightResponse();
  if (req.method !== 'GET' && !(await isAdmin(supabase, req.headers.get('Authorization')))) return jsonResponse({ error: 'Acesso negado' }, 403);
  if (req.method !== 'POST') return jsonResponse({ error: 'Metodo nao permitido' }, 405);

  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) {
      return jsonResponse({ error: 'Arquivo muito grande (limite de ~6MB para upload via funcao)' }, 413);
    }

    const body = JSON.parse(raw);
    const { fileName, fileBase64, contentType, bucket } = body;

    if (!fileName || !fileBase64 || !contentType) {
      return jsonResponse({ error: 'Campos obrigatorios: fileName, fileBase64, contentType' }, 400);
    }

    const formats = {images: ['image/jpeg','image/webp','image/png','image/avif'], videos: ['video/mp4','video/webm']};
    const dest = bucket ?? 'images';
    if (!Object.hasOwn(formats, dest) || !formats[dest].includes(contentType) ||
        typeof fileBase64 !== 'string' || fileBase64.length > 6*1024*1024 ||
        typeof fileName !== 'string' || /[\\/]/.test(fileName)) return jsonResponse({ error: 'Arquivo inválido' }, 400);
    const buffer = Buffer.from(fileBase64, 'base64');
    const uniqueFileName = `perfumes/${Date.now()}-${fileName}`;
    const targetBucket = bucket || 'images';

    const { error } = await supabase.storage
      .from(targetBucket)
      .upload(uniqueFileName, buffer, { contentType, upsert: true });
    if (error) throw error;

    const { data: urlData } = supabase.storage.from(targetBucket).getPublicUrl(uniqueFileName);
    return jsonResponse({ url: urlData.publicUrl });
  } catch (err) {
    return errorResponse(err);
  }
}

export const config = {
  path: '/api/upload',
};
