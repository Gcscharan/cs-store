import { EJSON } from 'bson';
import { getPostgresPool,closePostgresPool } from './pool';
function canonical(value:any):any{
 if(value instanceof Date)return value.toISOString();
 if(value&&typeof value.toHexString==='function')return value.toHexString();
 if(Array.isArray(value))return value.map(canonical);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,canonical(value[k])]));
 return value;
}
export async function reconcileIdentityChallenges(){
 const client=await getPostgresPool().connect();const reports=[];
 try{
 await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 for(const collection of ['otps','pendingusers']){
 const table=collection==='otps'?'identity_otps':'pending_registrations';
 const counts=await client.query(`SELECT count(*)::int AS count FROM ${table}`);
 const report={collection,sourceCount:0,targetCount:counts.rows[0].count,matched:0,missing:0,mismatched:0,targetOnly:0,fields:{} as Record<string,number>};
 const extra=await client.query(`SELECT count(*)::int AS count FROM ${table} t WHERE NOT EXISTS(SELECT 1 FROM legacy_migration_records s WHERE s.source_name='mongodb' AND s.collection_name=$1 AND s.document->'_id'->>'$oid'=t.id)`,[collection]);report.targetOnly=extra.rows[0].count;
 let cursor='';
 while(true){
 const batch=await client.query("SELECT source_id,document FROM legacy_migration_records WHERE source_name='mongodb' AND collection_name=$1 AND source_id>$2 ORDER BY source_id LIMIT 100",[collection,cursor]);
 if(!batch.rows.length)break;
 for(const row of batch.rows){
 report.sourceCount++;const source:any=EJSON.deserialize(row.document);const id=String(source._id);
 const result=await client.query(collection==='otps'?`SELECT id AS "_id",phone,email,otp,type,order_id AS "orderId",payment_id AS "paymentId",expires_at AS "expiresAt",is_used AS "isUsed",attempts,created_at AS "createdAt",updated_at AS "updatedAt" FROM identity_otps WHERE id=$1`:`SELECT id AS "_id",name,email,phone,password_hash AS "passwordHash",expires_at AS "expiresAt",created_at AS "createdAt",updated_at AS "updatedAt" FROM pending_registrations WHERE id=$1`,[id]);
 const target=result.rows[0];if(!target){report.missing++;continue;}
 if(collection==='pendingusers')target.addresses=(await client.query('SELECT id AS "_id",label,address_line AS "addressLine",city,state,pincode,phone,lat,lng FROM pending_registration_addresses WHERE registration_id=$1 ORDER BY position',[id])).rows;
 const differences=Object.keys(source).filter(key=>key!=='__v'&&JSON.stringify(canonical(source[key]))!==JSON.stringify(canonical(target[key])));
 if(differences.length){report.mismatched++;for(const field of differences)report.fields[field]=(report.fields[field]||0)+1;}else report.matched++;
 }
 cursor=batch.rows[batch.rows.length-1].source_id;
 }
 reports.push(report);
 }
 await client.query('COMMIT');return reports;
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}
if(require.main===module)reconcileIdentityChallenges().then(reports=>{console.log(JSON.stringify(reports));if(reports.some(r=>r.missing||r.mismatched||r.targetOnly||r.sourceCount!==r.targetCount))process.exitCode=2;}).catch(()=>{console.error('Challenge reconciliation failed; no private values logged');process.exitCode=1;}).finally(closePostgresPool);
