import { isAdmin } from '../../admin.mjs';
import supabase from './utils/db-client.mjs';
import { jsonResponse, preflightResponse, errorResponse } from './utils/http.mjs';
const SETTINGS_KEY = 'hero_video';

async function getVideoSetting() {
  const { data, error } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', SETTINGS_KEY)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') {
    throw error;
  }

  return data?.value || null;
}

async function saveVideoSetting(videoUrl) {
  const { error } = await supabase
    .from('site_settings')
    .upsert(
      { key: SETTINGS_KEY, value: videoUrl, updated_at: new Date().toISOString() },
      { onConflict: 'key' }
    );

  if (error) throw error;
}

export default async function handler(req) {
  if (req.method === 'OPTIONS') return preflightResponse();
  if (req.method !== 'GET' && !(await isAdmin(supabase, req.headers.get('Authorization')))) return jsonResponse({ error: 'Acesso negado' }, 403);
  try {
    if (req.method === 'GET') return jsonResponse({ videoUrl: await getVideoSetting() });
    if (!['PUT', 'DELETE'].includes(req.method)) return jsonResponse({}, 405);
    const videoUrl = req.method === 'DELETE' ? '' : (await req.json()).videoUrl;
    if (req.method === 'PUT' && (typeof videoUrl !== 'string' || !videoUrl.startsWith('https://')))
      return jsonResponse({ error: 'Use uma URL HTTPS.' }, 400);
    await saveVideoSetting(videoUrl);
    return jsonResponse({ videoUrl: videoUrl || null });
  } catch (error) {
    return errorResponse(error);
  }
}
