import { getPostgresPool } from './pool';
import { IdentityRepository,IdentityUser } from './identityRepository';
import { PendingRegistrationRepository } from './pendingRegistrationRepository';
import { PostgresOtpRepository } from './otpRepository';
export type RegistrationResult={valid:true;user:IdentityUser}|{valid:false;reason:string};
/** OTP consumption, account/address creation and pending cleanup share a transaction. */
export async function completeRegistration(pendingId:string,phone:string,otp:string):Promise<RegistrationResult>{
 const client=await getPostgresPool().connect();
 try{
 await client.query('BEGIN');
 const pendingRepo=new PendingRegistrationRepository();
 const pending=await pendingRepo.findById(pendingId,client,true);
 if(!pending||pending.phone!==phone){await client.query('ROLLBACK');return {valid:false,reason:'Pending signup not found for this phone'};}
 const challenge=await new PostgresOtpRepository().consume(phone,'verification',otp,undefined,client);
 if(challenge!=='verified'){
 // Commit unsuccessful-attempt accounting, without modifying the pending account.
 await client.query('COMMIT');return {valid:false,reason:challenge==='exhausted'?'Maximum OTP attempts exceeded':'Invalid or expired OTP'};
 }
 const users=new IdentityRepository(client);
 const user=await users.create({name:pending.name,email:pending.email,phone:pending.phone,passwordHash:pending.passwordHash,mobileVerified:true});
 if(pending.addresses.length)await users.mutateAddresses(user._id,()=>pending.addresses.map(a=>({...a,postal_district:'',admin_district:''})));
 await pendingRepo.delete(pendingId,client);
 await client.query("DELETE FROM identity_otps WHERE phone=$1 AND type='verification' AND is_used=false",[phone]);
 const result=await users.findById(user._id);
 await client.query('COMMIT');return {valid:true,user:result!};
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}
