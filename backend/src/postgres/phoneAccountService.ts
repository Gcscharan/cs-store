import { getPostgresPool } from './pool';
import { IdentityRepository,IdentityUser } from './identityRepository';
import { PostgresOtpRepository } from './otpRepository';
export type PhoneAccountResult={valid:true;user:IdentityUser|null;requiresOnboarding:boolean}|{valid:false;reason:string};
const failure=(outcome:string):PhoneAccountResult=>({valid:false,reason:outcome==='exhausted'?'Maximum OTP attempts exceeded':'Invalid or expired OTP'});
export async function verifyAccountPhone(userId:string,otp:string):Promise<PhoneAccountResult>{
 const client=await getPostgresPool().connect();
 try{
 await client.query('BEGIN');
 const locked=await client.query('SELECT phone,is_deleted,deleted_at FROM app_users WHERE id=$1 FOR UPDATE',[userId]);
 const account=locked.rows[0];
 if(!account||account.is_deleted||account.deleted_at){await client.query('ROLLBACK');return {valid:false,reason:'Account not available'};}
 const result=await new PostgresOtpRepository().consume(account.phone,'verification',otp.trim(),undefined,client);
 if(result!=='verified'){await client.query('COMMIT');return failure(result);}
 const user=await new IdentityRepository(client).update(userId,{mobileVerified:true});
 await client.query("DELETE FROM identity_otps WHERE phone=$1 AND type='verification' AND is_used=false",[account.phone]);
 await client.query('COMMIT');return {valid:true,user,requiresOnboarding:false};
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}
export async function resolvePhoneLogin(phone:string,otp:string):Promise<PhoneAccountResult>{
 const normalized=phone.replace(/\D/g,'');
 if(!/^[6-9]\d{9}$/.test(normalized))return {valid:false,reason:'Invalid phone number'};
 const client=await getPostgresPool().connect();
 try{
 await client.query('BEGIN');
 await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['phone:'+normalized]);
 const locked=await client.query('SELECT id,is_deleted,deleted_at FROM app_users WHERE phone=$1 FOR UPDATE',[normalized]);
 const account=locked.rows[0];
 if(account&&(account.is_deleted||account.deleted_at)){await client.query('ROLLBACK');return {valid:false,reason:'Account is deleted'};}
 const result=await new PostgresOtpRepository().consume(normalized,account?'login':'signup',otp.trim(),undefined,client);
 if(result!=='verified'){await client.query('COMMIT');return failure(result);}
 const user=account?await new IdentityRepository(client).findById(account.id):null;
 await client.query('COMMIT');return {valid:true,user,requiresOnboarding:!user};
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}
