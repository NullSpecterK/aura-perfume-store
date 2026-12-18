import { randomUUID } from 'node:crypto';

const formats = new Map([
 ['image/jpeg',['images','jpg',b=>b.subarray(0,3).toString('hex')==='ffd8ff']],
 ['image/png',['images','png',b=>b.subarray(0,8).toString('hex')==='89504e470d0a1a0a']],
 ['image/webp',['images','webp',b=>b.toString('ascii',0,4)==='RIFF' && b.toString('ascii',8,12)==='WEBP']],
 ['image/avif',['images','avif',b=>b.toString('ascii',4,12)==='ftypavif']],
 ['video/mp4',['videos','mp4',b=>/^ftyp(isom|mp4[12]|avc1|iso[2-9]|M4V )/.test(b.toString('ascii',4,12))]],
 ['video/webm',['videos','webm',b=>b.subarray(0,4).toString('hex')==='1a45dfa3' && b.subarray(0,128).includes('webm')]]
]);

export async function upload(client, user, body) {
  const {contentType, fileBase64, bucket='images'} = body || {};
  const spec=formats.get(contentType);
  const invalid=[400,{error:'Tipo, conteúdo ou tamanho inválido.'}];
  if (!spec || spec[0]!==bucket || typeof fileBase64!=='string' || fileBase64.length>5592408 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(fileBase64)) return invalid;
  const bytes=Buffer.from(fileBase64,'base64');
  if (bytes.length<16 || bytes.length>4194304 || !spec[2](bytes) || bytes.toString('base64')!==fileBase64) return invalid;
  const {data,error}=await client.rpc('reserve_upload',{actor:user,amount:bytes.length});
  if(error) throw error;
  if(data!==true) return [429,{error:'Limite de envio atingido. Tente mais tarde.'}];
  const target=client.storage.from(bucket);
  const path=(bucket==='images'?'perfumes/':'hero/')+randomUUID()+'.'+spec[1];
  const result=await target.upload(path,bytes,{contentType,upsert:false});
  if(result.error) throw result.error;
  return [200,{url:target.getPublicUrl(path).data.publicUrl}];
}
