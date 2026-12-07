import { randomBytes,timingSafeEqual } from 'crypto';
import { PoolClient } from 'pg';
import { getPostgresPool } from './pool';
export type ChallengeType='payment'|'login'|'verification'|'signup';
export interface ChallengeInput {phone:string;email?:string;otp:string;type:ChallengeType;orderId?:string;paymentId?:string;expiresAt:Date}
export class PostgresOtpRepository {
 async create(input:ChallengeInput):Promise<string>{
 const id=randomBytes(12).toString('hex');
 await getPostgresPool().query(`INSERT INTO identity_otps(id,phone,email,otp,type,order_id,payment_id,expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,[id,input.phone.trim(),input.email?.trim().toLowerCase()||null,input.otp,input.type,input.orderId||null,input.paymentId||null,input.expiresAt]);
 return id;
 }
 /** Row locking makes verification/attempt accounting and single use atomic. */
 async consume(phone:string,type:ChallengeType,candidate:string,orderId?:string,transaction?:PoolClient,paymentId?:string):Promise<'verified'|'invalid'|'expired'|'exhausted'|'missing'>{
 const client=transaction||await getPostgresPool().connect();
 try{
 if(!transaction)await client.query('BEGIN');
 const result=await client.query(`SELECT * FROM identity_otps WHERE phone=$1 AND type=$2 AND is_used=false
 AND ($3::text IS NULL OR order_id=$3) AND ($4::text IS NULL OR payment_id=$4) ORDER BY created_at DESC,id DESC LIMIT 1 FOR UPDATE`,[phone.trim(),type,orderId||null,paymentId||null]);
 const row=result.rows[0];let outcome:'verified'|'invalid'|'expired'|'exhausted'|'missing'='missing';
 if(row){
 if(row.expires_at.getTime()<=Date.now())outcome='expired';
 else if(row.attempts>=3)outcome='exhausted';
 else{
 const expected=Buffer.from(row.otp);const actual=Buffer.from(candidate);
 const matches=expected.length===actual.length&&timingSafeEqual(Uint8Array.from(expected),Uint8Array.from(actual));
 await client.query('UPDATE identity_otps SET attempts=attempts+1,is_used=$2,updated_at=now() WHERE id=$1',[row.id,matches]);
 outcome=matches?'verified':'invalid';
 }
 }
 if(!transaction)await client.query('COMMIT');return outcome;
 }catch(error){if(!transaction)await client.query('ROLLBACK');throw error;}finally{if(!transaction)client.release();}
 }
 async findPaymentChallenge(paymentId:string,phone:string):Promise<{id:string;orderId:string|null;expiresAt:Date;isUsed:boolean}|null>{
 const result=await getPostgresPool().query(`SELECT id,order_id AS "orderId",expires_at AS "expiresAt",is_used AS "isUsed" FROM identity_otps WHERE payment_id=$1 AND phone=$2 AND type='payment' ORDER BY created_at DESC,id DESC LIMIT 1`,[paymentId,phone.trim()]);
 return result.rows[0]||null;
 }
 async consumePayment(paymentId:string,phone:string,candidate:string){
 return this.consume(phone,'payment',candidate,undefined,undefined,paymentId);
 }
 async resetPaymentChallenge(paymentId:string,phone:string,otp:string,expiresAt:Date):Promise<boolean>{
 const client=await getPostgresPool().connect();
 try{await client.query('BEGIN');
 const result=await client.query(`SELECT id FROM identity_otps WHERE payment_id=$1 AND phone=$2 AND type='payment' ORDER BY created_at DESC,id DESC LIMIT 1 FOR UPDATE`,[paymentId,phone.trim()]);
 if(!result.rows[0]){await client.query('COMMIT');return false;}
 await client.query('UPDATE identity_otps SET otp=$2,is_used=false,attempts=0,expires_at=$3,updated_at=now() WHERE id=$1',[result.rows[0].id,otp,expiresAt]);
 await client.query('COMMIT');return true;
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 async pruneExpired():Promise<number>{return (await getPostgresPool().query('DELETE FROM identity_otps WHERE expires_at<=now()')).rowCount||0;}
}
