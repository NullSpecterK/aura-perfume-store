export async function adminId(client, authorization) {
  const match = /^Bearer ([^ ]+)$/i.exec(authorization || '');
  if (!match) return false;
  try {
    const { data, error } = await client.auth.getUser(match[1]);
    return !error && data?.user?.app_metadata?.role === 'admin' && data.user.id;
  } catch {
    return false;
  }
}

export async function isAdmin(client, authorization) {
  return Boolean(await adminId(client, authorization));
}

const fields = new Set(['name','brand','description','price','original_price','olfactory_family',
  'intensity','top_notes','heart_notes','base_notes','image_url','image_url_secondary','stock','featured','story']);
export function validPerfume(body, create) {
  if (!body || Array.isArray(body) || typeof body !== 'object' || !Object.keys(body).length) return false;
  if (create && (!body.name || body.price == null)) return false;
  return Object.entries(body).every(([key,v]) => {
    if (!fields.has(key)) return false;
    if (v === null) return !['name','price','stock','featured'].includes(key);
    if (key === 'stock') return Number.isSafeInteger(v) && v >= 0 && v <= 1000000;
    if (key === 'featured') return typeof v === 'boolean';
    if (key.endsWith('price')) return Number.isFinite(v) && v >= 0 && v <= 1000000;
    if (typeof v !== 'string' || v.length > 6000) return false;
    if (key === 'name') return !!v.trim() && v.length <= 180;
    if (key.startsWith('image_url') && v) return /^https:\/\/[^\s]+$/i.test(v);
    return true;
  });
}
