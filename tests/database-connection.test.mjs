import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {connectDatabase} from '../server/database.mjs';
// Pools connect lazily, so these tests never open a network connection.
const connect=()=>connectDatabase({engine:'postgres',databaseUrl:'postgresql://user:password@127.0.0.1:1/pixl',databaseTLS:false});
const lostConnection=()=>Object.assign(new Error('read ETIMEDOUT'),{code:'ETIMEDOUT'});
test('a dropped idle PostgreSQL connection is logged without ending the server',async t=>{
 const db=await connect();t.after(()=>db.close());const log=t.mock.method(console,'error',()=>{});
 assert.doesNotThrow(()=>db.connection.emit('error',lostConnection()));
 assert.equal(log.mock.callCount(),1);assert(!JSON.stringify(log.mock.calls[0].arguments).includes('password'));
});
function fakeClient(respond){const client=new EventEmitter();client.sent=[];client.query=async sql=>{client.sent.push(sql);return respond(sql,client);};client.release=error=>{client.released={error,listening:client.listenerCount('error')>0};};return client;}
test('a connection lost during a batch reports the original error and discards the client',async t=>{
 const db=await connect();t.after(()=>db.close());const failure=lostConnection();
 const client=fakeClient((sql,c)=>{if(sql==='BEGIN')return{rowCount:0};if(sql!=='ROLLBACK')c.emit('error',failure);throw sql==='ROLLBACK'?new Error('Client is not queryable'):failure;});
 db.connection.connect=async()=>client;
 await assert.rejects(db.batch([db.prepare('UPDATE documents SET name=?').bind('x')]),error=>error===failure);
 assert.equal(client.released.error,failure);assert.equal(client.released.listening,true);assert.equal(client.listenerCount('error'),0);
});
test('an ordinary batch failure rolls back and keeps the client',async t=>{
 const db=await connect();t.after(()=>db.close());const failure=new Error('constraint');
 const client=fakeClient(sql=>{if(sql.startsWith('UPDATE'))throw failure;return{rowCount:0};});db.connection.connect=async()=>client;
 await assert.rejects(db.batch([db.prepare('UPDATE documents SET name=?').bind('x')]),error=>error===failure);
 assert.deepEqual(client.sent.slice(-1),['ROLLBACK']);assert.equal(client.released.error,undefined);
});
