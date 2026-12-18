import { upload } from '../media.mjs';
import { adminId } from '../admin.mjs';
import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const user = await adminId(supabase, req.headers?.authorization);
  if (!user) return res.status(403).json({error:'Acesso negado'});

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const [status,data] = await upload(supabase,user,req.body);
    return res.status(status).json(data);
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'Erro interno' });
  }
}