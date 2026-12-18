export async function isAdmin(client, authorization) {
  const match = /^Bearer ([^ ]+)$/i.exec(authorization || '');
  if (!match) return false;
  try {
    const { data, error } = await client.auth.getUser(match[1]);
    return !error && data?.user?.app_metadata?.role === 'admin';
  } catch {
    return false;
  }
}
