import {test} from 'node:test';
import assert from 'node:assert/strict';
import {isAdmin,validPerfume} from './admin.mjs';
import {upload} from './media.mjs';

test('papéis e catálogo', async()=>{
  const client={auth:{getUser:async role=>({data:{user:{id:'demo',app_metadata:{role}}}})}};
  assert.equal(await isAdmin(client,''),false);
  assert.equal(await isAdmin(client,'Bearer user'),false);
  assert.equal(await isAdmin(client,'Bearer admin'),true);
  assert(validPerfume({name:'Teste',price:5},true));
  assert(!validPerfume({price:1,other:true},false));
  assert(!validPerfume({stock:-1},false));
});
test('arquivo inválido não consome reserva',async()=>{
  assert.equal((await upload({},'demo',{bucket:'other'}))[0],400);
});
