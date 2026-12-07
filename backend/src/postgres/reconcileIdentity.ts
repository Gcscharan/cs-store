import { EJSON } from 'bson';
import { IdentityRepository } from './identityRepository';
import { getPostgresPool,closePostgresPool } from './pool';

export interface IdentityLinkAuditRecord {
 id:string;
 phone?:string|null;
}

export interface IdentityLinkAudit {
 sourceCount:number;
 targetCount:number;
 idMatched:number;
 idMatchedPhoneMismatch:number;
 uniquePhoneCandidateIdMismatch:number;
 ambiguousPhoneIdMatches:number;
 missingIdentity:number;
 sourceWithoutId:number;
 targetWithoutId:number;
 duplicateSourceIdGroups:number;
 duplicateTargetIdGroups:number;
 duplicateSourcePhoneGroups:number;
 duplicateTargetPhoneGroups:number;
 targetOnly:number;
}

function safeId(value:unknown):string {
 return String(value??'').trim().toLowerCase();
}

// Intentionally use the stored phone string exactly (apart from outer whitespace).
// No phone canonicalization or automatic linking policy is inferred here.
function safePhoneKey(value:unknown):string {
 return typeof value==='string'?value.trim():'';
}

function countsBy<T>(records:T[],keyOf:(record:T)=>string):Map<string,number> {
 const counts=new Map<string,number>();
 for(const record of records){const key=keyOf(record);if(key)counts.set(key,(counts.get(key)||0)+1);}
 return counts;
}

function duplicateGroupCount(counts:Map<string,number>):number {
 let groups=0;for(const count of counts.values())if(count>1)groups++;return groups;
}

/**
 * Classify staged Mongo identities against PostgreSQL identities without
 * returning IDs, phone numbers, email addresses, or any other personal value.
 * A phone-only match is a manual-review candidate, never an automatic link.
 */
export function analyzeIdentityLinks(
 sourceRecords:IdentityLinkAuditRecord[],
 targetRecords:IdentityLinkAuditRecord[]
):IdentityLinkAudit {
 const sourceIds=countsBy(sourceRecords,record=>safeId(record.id));
 const targetIds=countsBy(targetRecords,record=>safeId(record.id));
 const sourcePhones=countsBy(sourceRecords,record=>safePhoneKey(record.phone));
 const targetPhones=countsBy(targetRecords,record=>safePhoneKey(record.phone));
 const sourceById=new Map<string,IdentityLinkAuditRecord[]>();
 const targetById=new Map<string,IdentityLinkAuditRecord[]>();
 const targetByPhone=new Map<string,IdentityLinkAuditRecord[]>();
 const add=(map:Map<string,IdentityLinkAuditRecord[]>,key:string,record:IdentityLinkAuditRecord)=>{
  if(!key)return;const values=map.get(key)||[];values.push(record);map.set(key,values);
 };
 for(const record of sourceRecords)add(sourceById,safeId(record.id),record);
 for(const record of targetRecords){add(targetById,safeId(record.id),record);add(targetByPhone,safePhoneKey(record.phone),record);}

 let idMatched=0,idMatchedPhoneMismatch=0,uniquePhoneCandidateIdMismatch=0,ambiguousPhoneIdMatches=0,missingIdentity=0;
 let sourceWithoutId=0,targetWithoutId=0;
 for(const record of sourceRecords){
  const id=safeId(record.id);if(!id){sourceWithoutId++;continue;}
  const byId=targetById.get(id)||[];
  if(byId.length){
   idMatched++;
   const sourcePhone=safePhoneKey(record.phone);
   if(sourcePhone&&byId.some(target=>safePhoneKey(target.phone)!==sourcePhone))idMatchedPhoneMismatch++;
   continue;
  }
  const phone=safePhoneKey(record.phone);const byPhone=phone?targetByPhone.get(phone)||[]:[];
  if(byPhone.length===1)uniquePhoneCandidateIdMismatch++;
  else if(byPhone.length>1)ambiguousPhoneIdMatches++;
  else missingIdentity++;
 }
 for(const record of targetRecords)if(!safeId(record.id))targetWithoutId++;
 let targetOnly=0;
 for(const id of targetIds.keys())if(!sourceIds.has(id))targetOnly++;

 return {
  sourceCount:sourceRecords.length,targetCount:targetRecords.length,idMatched,idMatchedPhoneMismatch,
  uniquePhoneCandidateIdMismatch,ambiguousPhoneIdMatches,missingIdentity,sourceWithoutId,targetWithoutId,
  duplicateSourceIdGroups:duplicateGroupCount(sourceIds),duplicateTargetIdGroups:duplicateGroupCount(targetIds),
  duplicateSourcePhoneGroups:duplicateGroupCount(sourcePhones),duplicateTargetPhoneGroups:duplicateGroupCount(targetPhones),targetOnly,
 };
}

/** Allow the CLI only on an explicitly selected disposable loopback test DB. */
export function assertSafeIdentityAuditInvocation(args:string[],env:Record<string,string|undefined>):void {
 if(!args.includes('--read-only-audit'))throw new Error('Explicit --read-only-audit flag required');
 if(env.NODE_ENV!=='test')throw new Error('NODE_ENV=test is required');
 if(env.IDENTITY_RECONCILIATION_READ_ONLY!=='true')throw new Error('IDENTITY_RECONCILIATION_READ_ONLY=true is required');
 const connectionString=env.POSTGRES_URL;
 if(!connectionString)throw new Error('POSTGRES_URL is required');
 let parsed:URL;
 try{parsed=new URL(connectionString);}catch{throw new Error('POSTGRES_URL must be a valid PostgreSQL URL');}
 const host=parsed.hostname.toLowerCase();
 if(!['localhost','127.0.0.1','::1','[::1]'].includes(host))throw new Error('Identity audit only permits loopback PostgreSQL hosts');
 const database=decodeURIComponent(parsed.pathname.replace(/^\//,''));
 if(!/^vyaparasetu_test_[a-z0-9_]+$/i.test(database))throw new Error('Identity audit requires a dedicated vyaparasetu_test_* database');
}

const numericFields=new Set(['loyaltyPoints','totalOrders','completedOrders','cancelledOrders','totalSpent','averageOrderValue']);
function normalize(value:any):any{
 if(value instanceof Date)return value.toISOString();
 if(value&&typeof value.toHexString==='function')return value.toHexString();
 if(Array.isArray(value))return value.map(normalize);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,normalize(value[k])]));
 return value;
}
export function identityDifferences(source:any,target:any):string[]{
 const differences:string[]=[];
 for(const key of Object.keys(source)){
 if(key==='__v')continue;
 // Mongoose creates a delivery-profile subdocument ID which has no relational business identity.
 let expected=source[key],actual=target[key];
 if(key==='deliveryProfile'&&expected){const {_id,...rest}=expected;expected=rest;}
 if(numericFields.has(key)&&expected!=null&&actual!=null){expected=String(expected);actual=String(actual);}
 if(JSON.stringify(normalize(expected))!==JSON.stringify(normalize(actual)))differences.push(key);
 }
 return differences;
}
export async function reconcileIdentity():Promise<{sourceCount:number;targetCount:number;matched:number;missing:number;mismatched:number;targetOnly:number;fields:Record<string,number>;linkAudit:IdentityLinkAudit}>{
 const pool=getPostgresPool();const client=await pool.connect();
 try{
 await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 const repository=new IdentityRepository(client);
 const counts=await client.query(`SELECT (SELECT count(*)::int FROM app_users) AS target_count,
 (SELECT count(*)::int FROM app_users u WHERE NOT EXISTS(SELECT 1 FROM legacy_migration_records s WHERE s.source_name='mongodb' AND s.collection_name='users' AND s.document->'_id'->>'$oid'=u.id)) AS target_only`);
 const report={sourceCount:0,targetCount:counts.rows[0].target_count,matched:0,missing:0,mismatched:0,targetOnly:counts.rows[0].target_only,fields:{} as Record<string,number>,linkAudit:null as unknown as IdentityLinkAudit};
 const targetRows=await client.query('SELECT id,phone FROM app_users');
 const sourceLinkRecords:IdentityLinkAuditRecord[]=[];
 const targetLinkRecords:IdentityLinkAuditRecord[]=targetRows.rows.map((row:any)=>({id:String(row.id||''),phone:typeof row.phone==='string'?row.phone:null}));
 let cursor='';
 while(true){
 const batch=await client.query("SELECT source_id,document FROM legacy_migration_records WHERE source_name='mongodb' AND collection_name='users' AND source_id>$1 ORDER BY source_id LIMIT 100",[cursor]);
 if(!batch.rows.length)break;
 for(const row of batch.rows){
 report.sourceCount++;
 const source:any=EJSON.deserialize(row.document);const target=await repository.findById(String(source._id),true);
 sourceLinkRecords.push({id:String(source?._id??''),phone:typeof source?.phone==='string'?source.phone:null});
 if(!target){report.missing++;continue;}
 const fields=identityDifferences(source,target);
 if(fields.length){report.mismatched++;for(const field of fields)report.fields[field]=(report.fields[field]||0)+1;}else report.matched++;
 }
 cursor=batch.rows[batch.rows.length-1].source_id;
 }
 report.linkAudit=analyzeIdentityLinks(sourceLinkRecords,targetLinkRecords);
 await client.query('COMMIT');return report;
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}
if(require.main===module){
 try{assertSafeIdentityAuditInvocation(process.argv.slice(2),process.env);}catch{console.error('Identity audit refused: explicit read-only mode and a disposable loopback vyaparasetu_test_* database are required.');process.exitCode=1;}
 if(!process.exitCode)reconcileIdentity().then(report=>{console.log(JSON.stringify(report));if(report.missing||report.mismatched||report.targetOnly||report.sourceCount!==report.targetCount||report.linkAudit.uniquePhoneCandidateIdMismatch||report.linkAudit.ambiguousPhoneIdMatches||report.linkAudit.duplicateSourcePhoneGroups||report.linkAudit.duplicateTargetPhoneGroups||report.linkAudit.duplicateSourceIdGroups||report.linkAudit.duplicateTargetIdGroups||report.linkAudit.sourceWithoutId||report.linkAudit.targetWithoutId)process.exitCode=2;}).catch(()=>{console.error('Identity reconciliation failed; no personal values logged');process.exitCode=1;}).finally(closePostgresPool);
}
