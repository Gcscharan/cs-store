import { randomBytes } from 'crypto';
import { PoolClient } from 'pg';
import { getPostgresPool } from './pool';
export interface PendingAddress { _id?:string;label:string;addressLine:string;city:string;state:string;pincode:string;phone:string;lat:number;lng:number }
export interface PendingRegistration { _id:string;name:string;email:string;phone:string;passwordHash:string;expiresAt:Date;createdAt:Date;updatedAt:Date;addresses:PendingAddress[] }
export class PendingRegistrationRepository {
 async create(input:Omit<PendingRegistration,'_id'|'createdAt'|'updatedAt'>):Promise<string>{
 const id=randomBytes(12).toString('hex');const client=await getPostgresPool().connect();
 try{await client.query('BEGIN');
 await client.query('INSERT INTO pending_registrations(id,name,email,phone,password_hash,expires_at) VALUES($1,$2,$3,$4,$5,$6)',[id,input.name.trim(),input.email.trim().toLowerCase(),input.phone.trim(),input.passwordHash,input.expiresAt]);
 for(const [position,a]of input.addresses.entries())await client.query('INSERT INTO pending_registration_addresses(id,registration_id,position,label,address_line,city,state,pincode,phone,lat,lng) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',[a._id||randomBytes(12).toString('hex'),id,position,a.label,a.addressLine,a.city,a.state,a.pincode,a.phone,a.lat,a.lng]);
 await client.query('COMMIT');return id;
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 async findById(id:string,client?:PoolClient,lock=false):Promise<PendingRegistration|null>{
 if(lock&&!client)throw new Error('Lock requires transaction client');
 const database=client||getPostgresPool();
 const result=await database.query(`SELECT id AS "_id",name,email,phone,password_hash AS "passwordHash",expires_at AS "expiresAt",created_at AS "createdAt",updated_at AS "updatedAt" FROM pending_registrations WHERE id=$1 AND expires_at>now()${lock?' FOR UPDATE':''}`,[id]);
 if(!result.rows[0])return null;
 const addresses=await database.query('SELECT id AS "_id",label,address_line AS "addressLine",city,state,pincode,phone,lat,lng FROM pending_registration_addresses WHERE registration_id=$1 ORDER BY position',[id]);
 return {...result.rows[0],addresses:addresses.rows};
 }
 async delete(id:string,client?:PoolClient):Promise<boolean>{return Boolean((await (client||getPostgresPool()).query('DELETE FROM pending_registrations WHERE id=$1',[id])).rowCount);}
 async pruneExpired():Promise<number>{return (await getPostgresPool().query('DELETE FROM pending_registrations WHERE expires_at<=now()')).rowCount||0;}
}
