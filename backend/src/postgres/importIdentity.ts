import { EJSON } from 'bson';
import { getPostgresPool,closePostgresPool } from './pool';
const fields:Record<string,string>={name:'name',phone:'phone',email:'email',avatar:'avatar',passwordHash:'password_hash',role:'role',status:'status',isDeleted:'is_deleted',deletedAt:'deleted_at',notificationPreferences:'notification_preferences',appLanguage:'app_language',preferredLanguage:'preferred_language',isProfileComplete:'is_profile_complete',mobileVerified:'mobile_verified',pushToken:'push_token',expoPushToken:'expo_push_token',loyaltyPoints:'loyalty_points',loyaltyTier:'loyalty_tier',referralCode:'referral_code',referredBy:'referred_by',lastLoginAt:'last_login_at',totalOrders:'total_orders',completedOrders:'completed_orders',cancelledOrders:'cancelled_orders',totalSpent:'total_spent',averageOrderValue:'average_order_value',createdAt:'created_at',updatedAt:'updated_at'};
const id=(value:any):string=>String(value);
export async function importIdentity(apply:boolean):Promise<void>{
 const pool=getPostgresPool();const client=await pool.connect();let count=0;
 try{
 await client.query('BEGIN');await client.query('SET CONSTRAINTS ALL DEFERRED');
 // Keyset batches bound source memory. A single transaction preserves referrals and child relationships.
 let cursor='';
 while(true){
 const source=await client.query("SELECT source_id,document FROM legacy_migration_records WHERE source_name='mongodb' AND collection_name='users' AND source_id>$1 ORDER BY source_id LIMIT 100",[cursor]);
 if(!source.rows.length)break;
 for(const row of source.rows){
 const doc:any=EJSON.deserialize(row.document);const userId=id(doc._id);
 const columns=['id'];const values:any[]=[userId];
 for(const [key,column] of Object.entries(fields))if(doc[key]!==undefined){columns.push(column);values.push(key==='referredBy'&&doc[key]!==null?id(doc[key]):key==='notificationPreferences'?JSON.stringify(doc[key]):doc[key]);}
 await client.query(`INSERT INTO app_users(${columns.join(',')}) VALUES(${values.map((_,i)=>'$'+(i+1)).join(',')}) ON CONFLICT(id) DO UPDATE SET ${columns.slice(1).map(c=>`${c}=EXCLUDED.${c}`).join(',')}`,values);
 await client.query('DELETE FROM user_addresses WHERE user_id=$1',[userId]);
 for(const [position,a] of (doc.addresses||[]).entries()){
 await client.query(`INSERT INTO user_addresses(id,user_id,position,name,label,pincode,city,state,postal_district,admin_district,address_line,phone,lat,lng,is_default,is_geocoded,coords_source,validation_source,gps_accuracy) VALUES(${Array.from({length:19},(_,i)=>'$'+(i+1)).join(',')})`,[id(a._id),userId,position,a.name||'',a.label,a.pincode,a.city,a.state,a.postal_district,a.admin_district,a.addressLine,a.phone||'',a.lat,a.lng,a.isDefault||false,a.isGeocoded||false,a.coordsSource||'unresolved',a.validationSource||'manual',a.gpsAccuracy??null]);
 }
 await client.query('DELETE FROM user_oauth_identities WHERE user_id=$1',[userId]);
 for(const [position,o] of (doc.oauthProviders||[]).entries())await client.query('INSERT INTO user_oauth_identities(id,user_id,provider,provider_id,position) VALUES($1,$2,$3,$4,$5)',[id(o._id),userId,o.provider,o.providerId,position]);
 await client.query('DELETE FROM user_delivery_profiles WHERE user_id=$1',[userId]);
 if(doc.deliveryProfile){
 const d=doc.deliveryProfile;
 await client.query('INSERT INTO user_delivery_profiles(user_id,phone,vehicle_type,assigned_areas,aadhar_or_id,approved_at,approved_by) VALUES($1,$2,$3,$4,$5,$6,$7)',[userId,d.phone,d.vehicleType,d.assignedAreas||[],d.aadharOrId??null,d.approvedAt??null,d.approvedBy?id(d.approvedBy):null]);
 for(const [position,item] of (d.documents||[]).entries())await client.query('INSERT INTO user_delivery_documents(id,user_id,position,type,url,uploaded_at) VALUES($1,$2,$3,$4,$5,$6)',[id(item._id),userId,position,item.type,item.url,item.uploadedAt]);
 }
 count++;
 }
 cursor=source.rows[source.rows.length-1].source_id;
 }
 await client.query(apply?'COMMIT':'ROLLBACK');console.log(JSON.stringify({users:count,mode:apply?'apply':'dry-run'}));
 }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
if(require.main===module)importIdentity(process.argv.includes('--apply')).catch(()=>{console.error('Identity import failed; transaction rolled back. Inspect source validation without logging private data.');process.exitCode=1;}).finally(closePostgresPool);
