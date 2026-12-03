import { getPostgresPool } from './pool';
export interface ProductPreference { productId: string; score: number; clickCount: number; lastUpdated: Date }
export interface CategoryPreference { category: string; score: number; lastUpdated: Date }
export async function updatePreferences(userId:string,productId:string,category?:string):Promise<void>{
 const client=await getPostgresPool().connect();
 try{
 await client.query('BEGIN');
 await client.query(`DELETE FROM user_preferences WHERE last_updated < now()-interval '90 days'`);
 await client.query(`DELETE FROM user_category_preferences WHERE last_updated < now()-interval '90 days'`);
 await client.query(`INSERT INTO user_preferences(user_id,product_id,score,click_count) VALUES($1,$2,1,1)
 ON CONFLICT(user_id,product_id) DO UPDATE SET score=user_preferences.score+0.5,
 click_count=user_preferences.click_count+1,last_updated=now(),updated_at=now()`,[userId,productId]);
 if(category) await client.query(`INSERT INTO user_category_preferences(user_id,category,score,product_count) VALUES($1,$2,0.5,1)
 ON CONFLICT(user_id,category) DO UPDATE SET score=user_category_preferences.score+0.3,
 product_count=user_category_preferences.product_count+1,last_updated=now(),updated_at=now()`,[userId,category]);
 await client.query('COMMIT');
 }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
export async function readProductPreferences(userId:string,limit?:number):Promise<ProductPreference[]>{
 const result=await getPostgresPool().query<ProductPreference>(`SELECT product_id AS "productId",score,click_count::float8 AS "clickCount",last_updated AS "lastUpdated"
 FROM user_preferences WHERE user_id=$1 AND last_updated >= now()-interval '90 days' ORDER BY score DESC,product_id LIMIT $2`,[userId,limit === undefined ? null : Math.max(0,Math.floor(limit))]);
 return result.rows;
}
export async function readCategoryPreferences(userId:string):Promise<CategoryPreference[]>{
 return (await getPostgresPool().query<CategoryPreference>(`SELECT category,score,last_updated AS "lastUpdated" FROM user_category_preferences
 WHERE user_id=$1 AND last_updated >= now()-interval '90 days'`,[userId])).rows;
}
