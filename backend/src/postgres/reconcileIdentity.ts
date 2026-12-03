import { EJSON } from 'bson';
import { IdentityRepository } from './identityRepository';
import { getPostgresPool,closePostgresPool } from './pool';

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
export async function reconcileIdentity():Promise<{sourceCount:number;targetCount:number;matched:number;missing:number;mismatched:number;targetOnly:number;fields:Record<string,number>}>{
 const pool=getPostgresPool();const client=await pool.connect();
 try{
 await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 const repository=new IdentityRepository(client);
 const counts=await client.query(`SELECT (SELECT count(*)::int FROM app_users) AS target_count,
 (SELECT count(*)::int FROM app_users u WHERE NOT EXISTS(SELECT 1 FROM legacy_migration_records s WHERE s.source_name='mongodb' AND s.collection_name='users' AND s.document->'_id'->>'$oid'=u.id)) AS target_only`);
 const report={sourceCount:0,targetCount:counts.rows[0].target_count,matched:0,missing:0,mismatched:0,targetOnly:counts.rows[0].target_only,fields:{} as Record<string,number>};
 let cursor='';
 while(true){
 const batch=await client.query("SELECT source_id,document FROM legacy_migration_records WHERE source_name='mongodb' AND collection_name='users' AND source_id>$1 ORDER BY source_id LIMIT 100",[cursor]);
 if(!batch.rows.length)break;
 for(const row of batch.rows){
 report.sourceCount++;
 const source:any=EJSON.deserialize(row.document);const target=await repository.findById(String(source._id),true);
 if(!target){report.missing++;continue;}
 const fields=identityDifferences(source,target);
 if(fields.length){report.mismatched++;for(const field of fields)report.fields[field]=(report.fields[field]||0)+1;}else report.matched++;
 }
 cursor=batch.rows[batch.rows.length-1].source_id;
 }
 await client.query('COMMIT');return report;
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}
if(require.main===module)reconcileIdentity().then(report=>{console.log(JSON.stringify(report));if(report.missing||report.mismatched||report.targetOnly||report.sourceCount!==report.targetCount)process.exitCode=2;}).catch(()=>{console.error('Identity reconciliation failed; no personal values logged');process.exitCode=1;}).finally(closePostgresPool);
