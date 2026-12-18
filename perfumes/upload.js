import { isAdmin } from '../admin.mjs';
import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && !(await isAdmin(supabase, req.headers?.authorization))) return res.status(403).json({error:'Acesso negado'});

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { fileName, fileBase64, contentType, bucket = 'images', } = req.body;
    const folder = bucket === 'videos' ? 'hero' : 'perfumes';
    
    if (!fileName || !fileBase64 || !contentType) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const formats = {images: ['image/jpeg','image/webp','image/png','image/avif'], videos: ['video/mp4','video/webm']};
    const dest = bucket ?? 'images';
    if (!Object.hasOwn(formats, dest) || !formats[dest].includes(contentType) ||
        typeof fileBase64 !== 'string' || fileBase64.length > 6*1024*1024 ||
        typeof fileName !== 'string' || /[\\/]/.test(fileName)) return res.status(400).json({error:'Arquivo inválido'});
    const buffer = Buffer.from(fileBase64, 'base64');
    const uniqueFileName = `${folder}/${Date.now()}-${fileName}`;
    
    const { error } = await supabase.storage
      .from(bucket)
      .upload(uniqueFileName, buffer, { contentType, upsert: true });
    
    if (error) throw error;

    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(uniqueFileName);
    
    return res.status(200).json({ url: urlData.publicUrl });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
}