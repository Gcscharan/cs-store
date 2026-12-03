import { EJSON } from 'bson';
import { getPostgresPool,closePostgresPool } from './pool';
/** Idempotent source-preserving import; invalid records retain staging and a durable error. */
export async function importIdentityChallenges(apply=false){
 const pool=getPostgresPool();const report={processed:0,imported:0,failed:0};
 for(const collection of ['otps','pendingusers']){
 let cursor='';
 while(true){
 const batch=await pool.query("SELECT source_id,document FROM legacy_migration_records WHERE source_name='mongodb' AND collection_name=$1 AND source_id>$2 ORDER BY source_id LIMIT 100",[collection,cursor]);
 if(!batch.rows.length)break;
 for(const row of batch.rows){
 const client=await pool.connect();report.processed++;
 try{
 await client.query('BEGIN');
 const d:any=EJSON.deserialize(row.document);const id=String(d._id);
 if(collection==='otps')await client.query(`INSERT INTO identity_otps(id,phone,email,otp,type,order_id,payment_id,expires_at,is_used,attempts,created_at,updated_at)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT(id) DO UPDATE SET phone=$2,email=$3,otp=$4,type=$5,order_id=$6,payment_id=$7,expires_at=$8,is_used=$9,attempts=$10,created_at=$11,updated_at=$12`,[id,d.phone,d.email??null,d.otp,d.type,d.orderId?String(d.orderId):null,d.paymentId??null,d.expiresAt,d.isUsed??false,d.attempts??0,d.createdAt,d.updatedAt||d.createdAt]);
 else{
 await client.query(`INSERT INTO pending_registrations(id,name,email,phone,password_hash,created_at,updated_at,expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8)
 ON CONFLICT(id) DO UPDATE SET name=$2,email=$3,phone=$4,password_hash=$5,created_at=$6,updated_at=$7,expires_at=$8`,[id,d.name,d.email,d.phone,d.passwordHash,d.createdAt,d.updatedAt||d.createdAt,d.expiresAt]);
 await client.query('DELETE FROM pending_registration_addresses WHERE registration_id=$1',[id]);
 for(const [position,a]of (d.addresses||[]).entries())await client.query(`INSERT INTO pending_registration_addresses(id,registration_id,position,label,address_line,city,state,pincode,phone,lat,lng) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,[String(a._id),id,position,a.label,a.addressLine,a.city,a.state,a.pincode,a.phone,a.lat,a.lng]);
 }
 await client.query("UPDATE legacy_migration_errors SET resolved_at=now() WHERE source_name='mongodb' AND collection_name=$1 AND phase='identity_challenge_import' AND source_id=$2",[collection,row.source_id]);
 await client.query(apply?'COMMIT':'ROLLBACK');report.imported++;
 }catch(error){
 await client.query('ROLLBACK');report.failed++;
 if(apply)await pool.query(`INSERT INTO legacy_migration_errors(source_name,collection_name,phase,source_id,error_code,error_message) VALUES('mongodb',$1,'identity_challenge_import',$2,'INVALID_RECORD','Source record failed relational validation; inspect protected staging') ON CONFLICT(source_name,collection_name,phase,source_id,error_code) DO UPDATE SET attempts=legacy_migration_errors.attempts+1,last_seen_at=now(),resolved_at=NULL`,[collection,row.source_id]);
 }finally{client.release();}
 }
 cursor=batch.rows[batch.rows.length-1].source_id;
 }
 }
 return report;
}
if(require.main===module)importIdentityChallenges(process.argv.includes('--apply')).then(r=>{console.log(JSON.stringify(r));if(r.failed)process.exitCode=2;}).catch(()=>{console.error('Identity challenge import failed');process.exitCode=1;}).finally(closePostgresPool);
