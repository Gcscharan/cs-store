import { getPostgresPool } from './pool';
export interface SearchContext { lastQuery:string; lastProducts:string[]; lastClickedProduct?:string }
export async function saveSearchContext(userId:string,sessionId:string,query:string,products:string[]):Promise<void>{
 await getPostgresPool().query(`INSERT INTO search_sessions(user_id,session_id,last_query,last_products) VALUES($1,$2,$3,$4)
 ON CONFLICT(user_id,session_id) DO UPDATE SET last_query=$3,last_products=$4,
 last_clicked_product=CASE WHEN search_sessions.updated_at < now()-interval '24 hours' THEN NULL ELSE search_sessions.last_clicked_product END,updated_at=now()`,[userId,sessionId,query,products]);
 await prune();
}
export async function saveSessionClick(userId:string,sessionId:string,productId:string):Promise<void>{
 await getPostgresPool().query(`INSERT INTO search_sessions(user_id,session_id,last_clicked_product) VALUES($1,$2,$3)
 ON CONFLICT(user_id,session_id) DO UPDATE SET last_clicked_product=$3,
 last_query=CASE WHEN search_sessions.updated_at < now()-interval '24 hours' THEN '' ELSE search_sessions.last_query END,
 last_products=CASE WHEN search_sessions.updated_at < now()-interval '24 hours' THEN '{}'::text[] ELSE search_sessions.last_products END,updated_at=now()`,[userId,sessionId,productId]);
 await prune();
}
async function prune():Promise<void>{await getPostgresPool().query("DELETE FROM search_sessions WHERE updated_at < now()-interval '24 hours'");}
export async function readSearchContext(userId:string,sessionId:string):Promise<SearchContext|null>{
 const result=await getPostgresPool().query<SearchContext>(`SELECT last_query AS "lastQuery",last_products AS "lastProducts",last_clicked_product AS "lastClickedProduct"
 FROM search_sessions WHERE user_id=$1 AND session_id=$2 AND updated_at>=now()-interval '24 hours'`,[userId,sessionId]);
 const row=result.rows[0];if(!row)return null;
 return {...row,lastClickedProduct:row.lastClickedProduct ?? undefined};
}
