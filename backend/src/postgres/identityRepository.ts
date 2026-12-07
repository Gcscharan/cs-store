import { randomBytes } from 'crypto';
import { Pool, PoolClient } from 'pg';
import { getPostgresPool } from './pool';

export interface IdentityUser {
 _id:string; name:string|null; phone:string; email:string|null; role:'customer'|'admin'|'delivery';
 status:'pending'|'active'|'suspended'; isDeleted:boolean; deletedAt:Date|null;
 passwordHash?:string; addresses:Record<string,unknown>[]; oauthProviders:Record<string,unknown>[];
 [key:string]:unknown;
}
const columns:Record<string,string>={name:'name',phone:'phone',email:'email',avatar:'avatar',passwordHash:'password_hash',role:'role',status:'status',isDeleted:'is_deleted',deletedAt:'deleted_at',notificationPreferences:'notification_preferences',appLanguage:'app_language',preferredLanguage:'preferred_language',isProfileComplete:'is_profile_complete',mobileVerified:'mobile_verified',pushToken:'push_token',expoPushToken:'expo_push_token',loyaltyPoints:'loyalty_points',loyaltyTier:'loyalty_tier',referralCode:'referral_code',referredBy:'referred_by',lastLoginAt:'last_login_at',totalOrders:'total_orders',completedOrders:'completed_orders',cancelledOrders:'cancelled_orders',totalSpent:'total_spent',averageOrderValue:'average_order_value',createdAt:'created_at',updatedAt:'updated_at'};
const selected=Object.entries(columns).filter(([k])=>k!=='passwordHash').map(([k,c])=>`${c} AS "${k}"`).join(',');
type Database=Pool|PoolClient;
export class IdentityRepository {
 constructor(private readonly database:Database=getPostgresPool()){}
 async findById(id:string,withPassword=false):Promise<IdentityUser|null>{return this.find('id',id,withPassword);}
 async findByPhone(phone:string,withPassword=false):Promise<IdentityUser|null>{return this.find('phone',phone,withPassword);}
 async findByEmail(email:string,withPassword=false):Promise<IdentityUser|null>{return this.find('email',email.trim().toLowerCase(),withPassword);}
 private async find(column:'id'|'phone'|'email',value:string,withPassword:boolean):Promise<IdentityUser|null>{
 if(!('release' in this.database)){
 const client=await this.database.connect();
 try{await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 const user=await new IdentityRepository(client).find(column,value,withPassword);
 await client.query('COMMIT');return user;
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }

 const result=await this.database.query(`SELECT id AS "_id",${selected}${withPassword?',password_hash AS "passwordHash"':''} FROM app_users WHERE ${column}=$1 ORDER BY created_at,id LIMIT 1`,[value]);
 if(!result.rows[0])return null;
 const user=result.rows[0];
 const addresses=await this.database.query(`SELECT id AS "_id",name,label,pincode,city,state,postal_district,admin_district,address_line AS "addressLine",phone,lat,lng,is_default AS "isDefault",is_geocoded AS "isGeocoded",coords_source AS "coordsSource",validation_source AS "validationSource",gps_accuracy AS "gpsAccuracy" FROM user_addresses WHERE user_id=$1 ORDER BY position`,[user._id]);
 const providers=await this.database.query('SELECT id AS "_id",provider,provider_id AS "providerId" FROM user_oauth_identities WHERE user_id=$1 ORDER BY position',[user._id]);
 const profile=await this.database.query(`SELECT phone,vehicle_type AS "vehicleType",assigned_areas AS "assignedAreas",aadhar_or_id AS "aadharOrId",approved_at AS "approvedAt",approved_by AS "approvedBy" FROM user_delivery_profiles WHERE user_id=$1`,[user._id]);
 let deliveryProfile;
 if(profile.rows[0]){
 const documents=await this.database.query('SELECT id AS "_id",type,url,uploaded_at AS "uploadedAt" FROM user_delivery_documents WHERE user_id=$1 ORDER BY position',[user._id]);
 deliveryProfile={...profile.rows[0],documents:documents.rows};
 }
 return {...user,addresses:addresses.rows.map(address=>{if(address.gpsAccuracy===null)delete address.gpsAccuracy;return address;}),oauthProviders:providers.rows,deliveryProfile};
 }
 async findByOAuth(provider:'google',providerId:string):Promise<IdentityUser|null>{
 const result=await this.database.query('SELECT DISTINCT user_id FROM user_oauth_identities WHERE provider=$1 AND provider_id=$2 ORDER BY user_id LIMIT 2',[provider,providerId]);
 if(result.rows.length>1&&result.rows[0].user_id!==result.rows[1].user_id)throw new Error('Ambiguous OAuth identity');
 return result.rows[0]?this.findById(result.rows[0].user_id):null;
 }
 async linkOAuth(userId:string,provider:'google',providerId:string):Promise<void>{
 if(!providerId.trim())throw new Error('Missing OAuth provider identifier');
 if(!('release' in this.database)){
 const client=await this.database.connect();
 try{await client.query('BEGIN');await new IdentityRepository(client).linkOAuth(userId,provider,providerId);await client.query('COMMIT');return;}
 catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 await this.database.query('SAVEPOINT identity_oauth_transaction_check');
 await this.database.query('RELEASE SAVEPOINT identity_oauth_transaction_check');
 await this.database.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[provider+':'+providerId]);
 const user=await this.database.query('SELECT id FROM app_users WHERE id=$1 AND is_deleted=false FOR UPDATE',[userId]);
 if(!user.rowCount)throw new Error('Active user not found');
 const existing=await this.database.query('SELECT user_id FROM user_oauth_identities WHERE provider=$1 AND provider_id=$2',[provider,providerId]);
 if(existing.rows.some(row=>row.user_id!==userId))throw new Error('OAuth identity belongs to another account');
 if(existing.rowCount)return;
 await this.database.query(`INSERT INTO user_oauth_identities(id,user_id,provider,provider_id,position)
 SELECT $1,$2,$3,$4,coalesce(max(position)+1,0) FROM user_oauth_identities WHERE user_id=$2`,[randomBytes(12).toString('hex'),userId,provider,providerId]);
 await this.database.query('UPDATE app_users SET updated_at=now() WHERE id=$1',[userId]);
 }
 async create(input:Record<string,unknown>):Promise<IdentityUser>{
 const values:unknown[]=[input._id||randomBytes(12).toString('hex')];const names=['id'];
 for(const [key,value] of Object.entries(input)){
 if(key==='_id')continue;if(!columns[key])throw new Error('Unsupported identity field: '+key);
 names.push(columns[key]);values.push(key==='notificationPreferences'?JSON.stringify(value):key==='email'&&typeof value==='string'?value.trim().toLowerCase():value);
 }
 if(!names.includes('created_at')){names.push('created_at');values.push(new Date());}
 if(!names.includes('updated_at')){names.push('updated_at');values.push(new Date());}
 await this.database.query(`INSERT INTO app_users(${names.join(',')}) VALUES(${values.map((_,i)=>'$'+(i+1)).join(',')})`,values);
 return (await this.findById(String(values[0])))!;
 }
 async update(id:string,input:Record<string,unknown>):Promise<IdentityUser|null>{
 const values:unknown[]=[id];const assignments:string[]=[];
 for(const [key,value]of Object.entries(input)){
 if(!columns[key]||key==='createdAt'||key==='updatedAt')throw new Error('Unsupported identity update: '+key);
 values.push(key==='notificationPreferences'?JSON.stringify(value):key==='email'&&typeof value==='string'?value.trim().toLowerCase():value);
 assignments.push(`${columns[key]}=$${values.length}`);
 }
 if(assignments.length)await this.database.query(`UPDATE app_users SET ${assignments.join(',')},updated_at=now() WHERE id=$1`,values);
 return this.findById(id);
 }
 /** Mutates the latest address list under a user row lock, avoiding stale document saves. */
 async mutateAddresses(id:string,mutate:(addresses:Record<string,unknown>[])=>Record<string,unknown>[]):Promise<IdentityUser|null>{
 if(!('release' in this.database)){
 const client=await this.database.connect();
 try{await client.query('BEGIN');const result=await new IdentityRepository(client).mutateAddresses(id,mutate);await client.query('COMMIT');return result;}
 catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 const client=this.database as PoolClient;
 // Caller-provided clients must already be in a transaction; reject accidental autocommit.
 await client.query('SAVEPOINT identity_address_transaction_check');
 await client.query('RELEASE SAVEPOINT identity_address_transaction_check');
 const locked=await client.query('SELECT id FROM app_users WHERE id=$1 FOR UPDATE',[id]);
 if(!locked.rowCount)return null;
 const current=await this.findById(id);
 const addresses=mutate(current!.addresses);
 await client.query('DELETE FROM user_addresses WHERE user_id=$1',[id]);
 for(const [position,a]of addresses.entries()){
 await client.query(`INSERT INTO user_addresses(id,user_id,position,name,label,pincode,city,state,postal_district,admin_district,address_line,phone,lat,lng,is_default,is_geocoded,coords_source,validation_source,gps_accuracy)
 VALUES(${Array.from({length:19},(_,i)=>'$'+(i+1)).join(',')})`,[a._id?String(a._id):randomBytes(12).toString('hex'),id,position,a.name??'',a.label,a.pincode,a.city,a.state,a.postal_district,a.admin_district,a.addressLine,a.phone??'',a.lat,a.lng,a.isDefault??false,a.isGeocoded??false,a.coordsSource??'unresolved',a.validationSource??'manual',a.gpsAccuracy??null]);
 }
 await client.query('UPDATE app_users SET updated_at=now() WHERE id=$1',[id]);
 return this.findById(id);
 }
 async setDeliveryProfile(id:string,profile:{phone:string;vehicleType:string;assignedAreas:string[];aadharOrId?:string;approvedAt?:Date;approvedBy?:string;documents:Array<{_id?:string;type:string;url:string;uploadedAt?:Date}>}|null):Promise<IdentityUser|null>{
 if(!('release' in this.database)){
 const client=await this.database.connect();
 try{await client.query('BEGIN');const result=await new IdentityRepository(client).setDeliveryProfile(id,profile);await client.query('COMMIT');return result;}
 catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 await this.database.query('SAVEPOINT identity_profile_transaction_check');
 await this.database.query('RELEASE SAVEPOINT identity_profile_transaction_check');
 const locked=await this.database.query('SELECT id FROM app_users WHERE id=$1 FOR UPDATE',[id]);
 if(!locked.rowCount)return null;
 if(profile){
 await this.database.query(`INSERT INTO user_delivery_profiles(user_id,phone,vehicle_type,assigned_areas,aadhar_or_id,approved_at,approved_by)
 VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(user_id) DO UPDATE SET phone=$2,vehicle_type=$3,assigned_areas=$4,aadhar_or_id=$5,approved_at=$6,approved_by=$7`,[id,profile.phone,profile.vehicleType,profile.assignedAreas,profile.aadharOrId??null,profile.approvedAt??null,profile.approvedBy??null]);
 await this.database.query('DELETE FROM user_delivery_documents WHERE user_id=$1',[id]);
 for(const [position,document]of profile.documents.entries())await this.database.query('INSERT INTO user_delivery_documents(id,user_id,position,type,url,uploaded_at) VALUES($1,$2,$3,$4,$5,$6)',[document._id||randomBytes(12).toString('hex'),id,position,document.type,document.url,document.uploadedAt||new Date()]);
 }else await this.database.query('DELETE FROM user_delivery_profiles WHERE user_id=$1',[id]);
 await this.database.query('UPDATE app_users SET updated_at=now() WHERE id=$1',[id]);
 return this.findById(id);
 }
 async delete(id:string):Promise<boolean>{return Boolean((await this.database.query('DELETE FROM app_users WHERE id=$1',[id])).rowCount);}
 /** Soft-delete and remove transient identity data without touching financial or claim history. */
 async deactivateForAccountDeletion(id:string,replacementPhone:string,identifiers:{phone?:string|null;email?:string|null}={}):Promise<{id:string;phone:string;email:string|null}|null>{
 if(!('release' in this.database)){
 const client=await this.database.connect();
 try{await client.query('BEGIN');const result=await new IdentityRepository(client).deactivateForAccountDeletion(id,replacementPhone,identifiers);await client.query('COMMIT');return result;}
 catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 const client=this.database as PoolClient;
 await client.query('SAVEPOINT identity_deletion_transaction_check');
 await client.query('RELEASE SAVEPOINT identity_deletion_transaction_check');
 const existing=await client.query('SELECT id,phone,email FROM app_users WHERE id=$1 FOR UPDATE',[id]);
 if(!existing.rowCount)return null;
 const old=existing.rows[0] as {id:string;phone:string;email:string|null};
 const phones=[...new Set([old.phone,identifiers.phone].filter((value):value is string=>Boolean(value)))];
 const emails=[...new Set([old.email,identifiers.email].filter((value):value is string=>Boolean(value)))];
 await client.query(`UPDATE app_users SET name='Deleted account',phone=$2,email=NULL,avatar=NULL,password_hash=NULL,
 is_profile_complete=false,mobile_verified=false,is_deleted=true,status='suspended',deleted_at=coalesce(deleted_at,now()),
 notification_preferences='{}'::jsonb,push_token=NULL,expo_push_token=NULL,referral_code=NULL,referred_by=NULL,updated_at=now()
 WHERE id=$1`,[id,replacementPhone]);
 await client.query('DELETE FROM user_addresses WHERE user_id=$1',[id]);
 await client.query('DELETE FROM user_oauth_identities WHERE user_id=$1',[id]);
 await client.query('DELETE FROM user_device_tokens WHERE user_id=$1',[id]);
 await client.query('DELETE FROM search_sessions WHERE user_id=$1',[id]);
 if(phones.length||emails.length){
  await client.query('DELETE FROM identity_otps WHERE phone=ANY($1::text[]) OR email=ANY($2::text[])',[phones,emails]);
  await client.query('DELETE FROM pending_registrations WHERE phone=ANY($1::text[]) OR email=ANY($2::text[])',[phones,emails]);
 }
 await client.query(`UPDATE user_delivery_profiles SET phone=$2,aadhar_or_id=NULL,assigned_areas='{}' WHERE user_id=$1`,[id,replacementPhone]);
 await client.query('DELETE FROM user_delivery_documents WHERE user_id=$1',[id]);
 return {id,phone:old.phone,email:old.email};
 }
}
