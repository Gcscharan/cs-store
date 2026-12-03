import { IdentityRepository,IdentityUser } from './identityRepository';
import { getPostgresPool } from './pool';
export type OAuthResolution={state:'existing';user:IdentityUser}|{state:'onboarding'}|{state:'deleted'};
/** Accept only claims already verified by the provider token verifier. */
export async function resolveVerifiedGoogleAccount(claims:{providerId:string;email:string;emailVerified:boolean}):Promise<OAuthResolution>{
 if(!claims.providerId.trim()||!claims.email.trim()||!claims.emailVerified)throw new Error('Verified Google identity and email required');
 const client=await getPostgresPool().connect();
 try{
 await client.query('BEGIN');
 const users=new IdentityRepository(client);
 await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['google:'+claims.providerId]);
 let user=await users.findByOAuth('google',claims.providerId);
 if(!user)user=await users.findByEmail(claims.email);
 if(!user){await client.query('COMMIT');return {state:'onboarding'};}
 const locked=await client.query('SELECT is_deleted,deleted_at FROM app_users WHERE id=$1 FOR UPDATE',[user._id]);
 if(!locked.rowCount){await client.query('COMMIT');return {state:'onboarding'};}
 if(locked.rows[0].is_deleted||locked.rows[0].deleted_at){await client.query('COMMIT');return {state:'deleted'};}
 await users.linkOAuth(user._id,'google',claims.providerId);
 user=(await users.findById(user._id))!;
 await client.query('COMMIT');return {state:'existing',user};
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}
