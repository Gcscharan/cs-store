import { v2 as cloudinary } from 'cloudinary';
import { createHash } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import https from 'https';
import { getPostgresPool, closePostgresPool } from './pool';
const MAX = 50 * 1024 * 1024;
const hash = (b: Buffer) => createHash('sha256').update(b).digest('hex');
function download(url: string): Promise<Buffer> {
 return new Promise((resolve,reject)=>{
 const u = new URL(url);
 if(u.protocol !== 'https:' || u.hostname !== 'res.cloudinary.com') return reject(new Error('UNAPPROVED_SOURCE'));
 const req=https.get(u,res=>{
 if(res.statusCode!==200){res.resume();reject(new Error('SOURCE_HTTP_'+res.statusCode));return;}
 const chunks:Buffer[]=[];let length=0;
 res.on('data',(chunk:Buffer)=>{length+=chunk.length;if(length>MAX){res.destroy(new Error('IMAGE_TOO_LARGE'));return;}chunks.push(chunk);});
 res.on('error',reject);res.on('end',()=>resolve(Buffer.concat(chunks)));
 });req.setTimeout(30000,()=>req.destroy(new Error('SOURCE_TIMEOUT')));req.on('error',reject);
 });
}
async function archive(key:string,metadata:unknown,load:()=>Promise<Buffer>):Promise<void>{
 const pool=getPostgresPool();
 const old=await pool.query("SELECT content,checksum_sha256 FROM legacy_image_archive WHERE source_key=$1 AND status='verified'",[key]);
 if(old.rows[0] && hash(old.rows[0].content)===old.rows[0].checksum_sha256)return;
 await pool.query(`INSERT INTO legacy_image_archive(source_key,source_metadata,status) VALUES($1,$2,'pending') ON CONFLICT(source_key) DO UPDATE SET source_metadata=$2,status='pending'`,[key,JSON.stringify(metadata)]);
 try{
 const bytes=await load();if(!bytes.length||bytes.length>MAX)throw new Error('INVALID_SIZE');
 // Decode the original to reject HTML/error payloads masquerading as images.
 await require('sharp')(bytes,{limitInputPixels:100000000}).metadata();
 const checksum=hash(bytes);
 await pool.query(`UPDATE legacy_image_archive SET content=$2,checksum_sha256=$3,byte_size=$4,status='pending',attempts=attempts+1,error_code=NULL WHERE source_key=$1`,[key,bytes,checksum,bytes.length]);
 const stored=await pool.query('SELECT content FROM legacy_image_archive WHERE source_key=$1',[key]);
 if(hash(stored.rows[0].content)!==checksum)throw new Error('CHECKSUM_MISMATCH');
 await pool.query("UPDATE legacy_image_archive SET status='verified',archived_at=now() WHERE source_key=$1",[key]);
 }catch(e){await pool.query("UPDATE legacy_image_archive SET status='failed',attempts=attempts+1,error_code=$2 WHERE source_key=$1",[key,e instanceof Error && /^[A-Z_0-9]+$/.test(e.message)?e.message:'IMAGE_ARCHIVE_FAILED']);}
}
async function main(){
 cloudinary.config({cloud_name:process.env.CLOUDINARY_CLOUD_NAME,api_key:process.env.CLOUDINARY_API_KEY,api_secret:process.env.CLOUDINARY_API_SECRET});
 for(const type of ['upload','private','authenticated']){
 let cursor:string|undefined;
 do{
 const page=await cloudinary.api.resources({resource_type:'image',type,max_results:100,next_cursor:cursor});
 for(const image of page.resources){
 await archive(`cloudinary:${type}:${image.asset_id}`,image,()=>download(image.secure_url));
 }
 cursor=page.next_cursor;
 }while(cursor);
 }
 const directory=path.resolve(process.env.LEGACY_SELFIE_DIRECTORY || 'uploads/selfies');
 for(const name of await fs.readdir(directory).catch(()=>[])){
 const file=path.join(directory,name);const info=await fs.lstat(file);
 if(!info.isFile()||info.isSymbolicLink())continue;
 await archive('server:selfies:'+name,{filename:name,modifiedAt:info.mtime,private:true},async()=>{if(info.size>MAX)throw new Error('IMAGE_TOO_LARGE');return fs.readFile(file);});
 }
 const result=await getPostgresPool().query('SELECT status,count(*)::int AS count,sum(byte_size)::text AS bytes FROM legacy_image_archive GROUP BY status');
 console.log(JSON.stringify({archive:result.rows}));
 if(result.rows.some(r=>r.status!=='verified'))process.exitCode=2;
}
if(require.main===module)main().catch(()=>{console.error('Image inventory/archive failed; rerun after checking source access');process.exitCode=1;}).finally(closePostgresPool);
