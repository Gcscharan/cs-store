import { getPostgresPool } from './pool';
export async function registerDeviceToken(userId:string,token:string,platform:string):Promise<void>{
 await getPostgresPool().query(`INSERT INTO user_device_tokens(user_id,token,platform) VALUES($1,$2,$3)
 ON CONFLICT(token) DO UPDATE SET user_id=$1,platform=$3,last_active_at=now(),updated_at=now()`,[userId,token,platform]);
 await getPostgresPool().query("DELETE FROM user_device_tokens WHERE last_active_at < now()-interval '90 days'");
}
export async function readDeviceTokens(userId:string):Promise<Array<{token:string}>>{
 return (await getPostgresPool().query<{token:string}>("SELECT token FROM user_device_tokens WHERE user_id=$1 AND last_active_at >= now()-interval '90 days'",[userId])).rows;
}
export async function removeDeviceToken(token:string,userId?:string):Promise<void>{
 await getPostgresPool().query('DELETE FROM user_device_tokens WHERE token=$1 AND ($2::text IS NULL OR user_id=$2)',[token,userId||null]);
}
export async function removeUserDeviceTokens(userId:string):Promise<void>{
 await getPostgresPool().query('DELETE FROM user_device_tokens WHERE user_id=$1',[userId]);
}
