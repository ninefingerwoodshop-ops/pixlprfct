import {mkdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {DocumentError} from '../lib/documents.mjs';
import {migrateTeamFeatures} from './team-schema.mjs';
export function postgresSQL(query) {
  let index = 0;
  return query.replace(/\b(organizationId|userId|teamId|teamMember)\b/g, '"$1"').replace(/instr\(lower\(name\),lower\(\?\)\)/g, 'strpos(lower(name),lower(?))').replace(/\?/g, () => '$' + (++index));
}
const numbers = row => row && Object.fromEntries(Object.entries(row).map(([key,value]) => [key, /^(revision|created_at|updated_at|deleted_at|lease_expires|resolved)$/.test(key) && value !== null ? Number(value) : value]));
export async function postgresPoolOptions(config){
  const parsed=new URL(config.databaseUrl);
  // URL SSL parameters override node-postgres's ssl object. Keep certificate
  // verification under server configuration, including for custom provider CAs.
  for(const key of [...parsed.searchParams.keys()])if(key.startsWith('ssl'))parsed.searchParams.delete(key);
  const ca=config.databaseCAFile?await readFile(config.databaseCAFile,'utf8'):undefined;
  return {connectionString:parsed.href,max:10,connectionTimeoutMillis:10000,idleTimeoutMillis:30000,
    ssl:config.databaseTLS===false&&!ca?false:{rejectUnauthorized:true,...(ca?{ca}:{})},
    ...(config.databaseSchema?{onConnect:async client=>{
      // Session poolers can discard startup options. Set and verify the schema
      // before the pool gives a connection to auth, migrations, or documents.
      await client.query('SELECT set_config($1,$2,false)',['search_path',config.databaseSchema]);
      const {rows}=await client.query('SELECT current_schema() AS schema');
      if(rows[0]?.schema!==config.databaseSchema)throw new Error('The configured database schema is missing or inaccessible.');
    }}:{}),
  };
}
export async function connectDatabase(config) {
  let connection, query, close, batch;
  if (config.engine === 'sqlite') {
    const {DatabaseSync} = await import('node:sqlite');
    if (config.sqlitePath !== ':memory:') await mkdir(path.dirname(config.sqlitePath), {recursive:true,mode:0o700});
    connection = new DatabaseSync(config.sqlitePath);
    connection.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
    const execute = (sql, args, mode) => { const statement=connection.prepare(sql); return mode==='all'?statement.all(...args):{changes:Number(statement.run(...args).changes)}; };
    query = async (sql,args=[],mode='all') => execute(sql,args,mode);
    batch = async (statements,options={}) => { connection.exec('BEGIN IMMEDIATE'); try { const result=statements.map(s=>({meta:execute(s.sql,s.args,'run')}));verifyBatch(result,options);connection.exec('COMMIT');return result; } catch(error) {connection.exec('ROLLBACK');throw error;} };
    close = async () => connection.close();
  } else if (config.engine === 'postgres') {
    const {Pool} = await import('pg');
    connection = new Pool({...await postgresPoolOptions(config),keepAlive:true});
    // A dropped idle connection is routine (pooler restarts, network changes,
    // sleep). The pool discards it and reconnects on the next query; without a
    // listener Node would exit instead.
    connection.on('error',error=>console.error('Database connection lost; reconnecting on the next request.',error.code??error.message));
    const execute = async (client,sql,args,mode) => {const result=await client.query(postgresSQL(sql),args);return mode==='all'?result.rows.map(numbers):{changes:result.rowCount};};
    query = (sql,args=[],mode='all') => execute(connection,sql,args,mode);
    batch = async (statements,options={}) => {
      const client=await connection.connect();let lost;
      // The pool stops listening while a client is checked out.
      const onError=error=>{lost=error;};client.on('error',onError);
      try{await client.query('BEGIN');const result=[];for(const s of statements)result.push({meta:await execute(client,s.sql,s.args,'run')});verifyBatch(result,options);await client.query('COMMIT');return result;}
      // Report the original failure, and never reuse a client that could not roll back.
      catch(error){await client.query('ROLLBACK').catch(failure=>{lost??=failure;});throw error;}
      finally{client.release(lost);client.removeListener('error',onError);}
    };
    close=()=>connection.end();
  } else {
    const {createPool} = await import('mysql2');
    const parsed=new URL(config.databaseUrl);parsed.search='';
    connection = createPool({uri:parsed.href,connectionLimit:10,connectTimeout:10000,supportBigNumbers:true,bigNumberStrings:true,...(config.databaseTLS!==false?{ssl:{rejectUnauthorized:true}}:{})});
    const pool=connection.promise();
    const execute=async(client,sql,args,mode)=>{const [result]=await client.execute(sql.replaceAll('"user"','`user`'),args);return mode==='all'?result.map(numbers):{changes:result.affectedRows};};
    query=(sql,args=[],mode='all')=>execute(pool,sql,args,mode);
    batch=async (statements,options={})=>{const client=await pool.getConnection();try{await client.beginTransaction();const results=[];for(const s of statements)results.push({meta:await execute(client,s.sql,s.args,'run')});verifyBatch(results,options);await client.commit();return results;}catch(error){await client.rollback();throw error;}finally{client.release();}};
    close=()=>pool.end();
  }
  const db={connection,query,close,batch,prepare(sql){return{bind(...args){return{sql,args,all:async()=>({results:await query(sql,args)}),first:async()=>(await query(sql,args))[0]??null,run:async()=>({meta:await query(sql,args,'run')})};}};}};
  return db;
}
export async function migrateDocuments(db, engine) {
  await migrateTeamFeatures(db,engine);
  const text=engine==='mysql'?'LONGTEXT':'TEXT';
  // Additive, repeatable bootstrap. Existing designs and revisions are never replaced.
  for (const sql of [
    `CREATE TABLE IF NOT EXISTS documents (id VARCHAR(64) PRIMARY KEY,owner VARCHAR(191) NOT NULL,name VARCHAR(256) NOT NULL,body ${text} NOT NULL,revision INTEGER NOT NULL DEFAULT 1,created_at BIGINT NOT NULL,updated_at BIGINT NOT NULL,deleted_at BIGINT)`,
    `CREATE TABLE IF NOT EXISTS document_versions (id VARCHAR(64) PRIMARY KEY,document_id VARCHAR(64) NOT NULL,owner VARCHAR(191) NOT NULL,name VARCHAR(256) NOT NULL,body ${text} NOT NULL,label VARCHAR(256) NOT NULL,revision INTEGER NOT NULL,created_at BIGINT NOT NULL,kind VARCHAR(16) NOT NULL DEFAULT 'named')`,
    `CREATE TABLE IF NOT EXISTS component_libraries (id VARCHAR(64) PRIMARY KEY,owner VARCHAR(191) NOT NULL,name VARCHAR(256) NOT NULL,revision INTEGER NOT NULL,policy ${text} NOT NULL,updated_at BIGINT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS component_library_versions (id VARCHAR(96) PRIMARY KEY,library_id VARCHAR(64) NOT NULL,owner VARCHAR(191) NOT NULL,name VARCHAR(256) NOT NULL,body ${text} NOT NULL,revision INTEGER NOT NULL,created_at BIGINT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS document_bodies (id VARCHAR(128) PRIMARY KEY,body ${text} NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS document_collaboration (document_id VARCHAR(64) PRIMARY KEY,owner VARCHAR(191) NOT NULL,default_role VARCHAR(16) NOT NULL DEFAULT 'editor',roles ${text} NOT NULL,revision INTEGER NOT NULL DEFAULT 1,lease_user VARCHAR(191),lease_client VARCHAR(64),lease_token VARCHAR(64),lease_expires BIGINT NOT NULL DEFAULT 0)`,
    `CREATE TABLE IF NOT EXISTS document_edit_requests (id VARCHAR(160) PRIMARY KEY,document_id VARCHAR(64) NOT NULL,owner VARCHAR(191) NOT NULL,user_id VARCHAR(191) NOT NULL,client_id VARCHAR(64) NOT NULL,created_at BIGINT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS document_comments (id VARCHAR(64) PRIMARY KEY,document_id VARCHAR(64) NOT NULL,owner VARCHAR(191) NOT NULL,thread_id VARCHAR(64) NOT NULL,author_id VARCHAR(191) NOT NULL,author_name VARCHAR(256) NOT NULL,body ${text} NOT NULL,anchor ${text} NOT NULL,resolved INTEGER NOT NULL DEFAULT 0,revision INTEGER NOT NULL DEFAULT 1,created_at BIGINT NOT NULL,updated_at BIGINT NOT NULL)`,
  ]) await db.query(sql,[],'run');
  const columns=engine==='sqlite'?await db.query('PRAGMA table_info(documents)'):engine==='mysql'?await db.query('SHOW COLUMNS FROM documents'):await db.query("SELECT column_name AS name FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='documents'");
  const policyColumns=engine==='sqlite'?await db.query('PRAGMA table_info(document_collaboration)'):engine==='mysql'?await db.query('SHOW COLUMNS FROM document_collaboration'):await db.query("SELECT column_name AS name FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='document_collaboration'");
  for(const [name,type]of [['editing_mode',"VARCHAR(16) NOT NULL DEFAULT 'handoff'"],['next_live_id','BIGINT NOT NULL DEFAULT 1000000']])if(!policyColumns.some(c=>(c.name??c.Field)===name))await db.query(`ALTER TABLE document_collaboration ADD COLUMN ${name} ${type}`,[],'run');
  if(!columns.some(column=>(column.name??column.Field)==='created_by'))await db.query('ALTER TABLE documents ADD COLUMN created_by VARCHAR(191)',[],'run');
  // A personal file has an unambiguous creator. Historical shared files have
  // no creator evidence and remain admin-only; never assign the last editor.
  await db.query("UPDATE documents SET created_by=substr(owner,6) WHERE created_by IS NULL AND owner LIKE 'user:%'",[],'run');
  await migrateStorageAccounting(db,engine);
  for (const [name,table,columns] of [['documents_owner_updated','documents','owner,updated_at'],['versions_document_created','document_versions','document_id,created_at,id'],['versions_owner','document_versions','owner'],['live_versions_owner','live_versions','owner'],['comments_document_created','document_comments','document_id,created_at,id'],['edit_requests_document_created','document_edit_requests','document_id,created_at']]) {
    if (engine==='mysql') { const indexes=await db.query(`SHOW INDEX FROM ${table} WHERE Key_name=?`,[name]);if(!indexes.length)await db.query(`CREATE INDEX ${name} ON ${table} (${columns})`,[],'run'); }
    else await db.query(`CREATE INDEX IF NOT EXISTS ${name} ON ${table} (${columns})`,[],'run');
  }
}
const columnNames=async(db,engine,table)=>(engine==='sqlite'?await db.query(`PRAGMA table_info(${table})`):engine==='mysql'?await db.query(`SHOW COLUMNS FROM ${table}`):await db.query('SELECT column_name AS name FROM information_schema.columns WHERE table_schema=current_schema() AND table_name=?',[table])).map(c=>c.name??c.Field);
export const byteLengthSQL=(engine,column)=>engine==='sqlite'?`length(CAST(${column} AS BLOB))`:engine==='postgres'?`octet_length(${column})`:`LENGTH(${column})`;
// Stored byte counts support optional quotas; body touch times make removing
// unreferenced large bodies safe against concurrent saves.
export async function migrateStorageAccounting(db,engine){
  for(const table of ['documents','document_versions','live_versions']){
    if(!(await columnNames(db,engine,table)).includes('body_bytes'))await db.query(`ALTER TABLE ${table} ADD COLUMN body_bytes BIGINT`,[],'run');
    await db.query(`UPDATE ${table} SET body_bytes=${byteLengthSQL(engine,'body')} WHERE body_bytes IS NULL`,[],'run');
  }
  const bodies=await columnNames(db,engine,'document_bodies');
  if(!bodies.includes('bytes'))await db.query('ALTER TABLE document_bodies ADD COLUMN bytes BIGINT',[],'run');
  if(!bodies.includes('touched_at'))await db.query('ALTER TABLE document_bodies ADD COLUMN touched_at BIGINT NOT NULL DEFAULT 0',[],'run');
  await db.query(`UPDATE document_bodies SET bytes=${byteLengthSQL(engine,'body')} WHERE bytes IS NULL`,[],'run');
}
export function databaseBodyStore(db,engine,clock=()=>Date.now()){
  return {
    // Every write refreshes touched_at, including when identical content already exists.
    async put(id,bytes){
      const body=new TextDecoder('utf-8',{fatal:true}).decode(bytes),upsert=engine==='mysql'?' ON DUPLICATE KEY UPDATE touched_at=VALUES(touched_at)':' ON CONFLICT (id) DO UPDATE SET touched_at=excluded.touched_at';
      await db.query(`INSERT INTO document_bodies (id,body,bytes,touched_at) VALUES (?,?,?,?)${upsert}`,[id,body,bytes.length,clock()],'run');
    },
    async get(id){const [row]=await db.query('SELECT body FROM document_bodies WHERE id=?',[id]);return row?{text:async()=>row.body}:null;},
  };
}

function verifyBatch(results,options){if(options.requireLastChange&&!results.at(-1)?.meta.changes)throw new DocumentError(409,'The file or its access changed. Refresh and try again.');}
