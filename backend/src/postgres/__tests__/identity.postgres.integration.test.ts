import { randomUUID } from 'crypto';
import { Pool } from 'pg';
import { runPostgresMigrations } from '../migrate';
import { getPostgresPool,closePostgresPool } from '../pool';
import { IdentityRepository } from '../identityRepository';
import { PostgresOtpRepository } from '../otpRepository';
import { PendingRegistrationRepository } from '../pendingRegistrationRepository';
import { completeRegistration } from '../registrationService';
import { resolveVerifiedGoogleAccount } from '../oauthAccountService';

const integration=process.env.RUN_POSTGRES_INTEGRATION==='true'?describe:describe.skip;
integration('PostgreSQL identity transactions in an isolated disposable schema',()=>{
 const schema='migration_test_'+randomUUID().replace(/-/g,'');
 let admin:Pool;let original:string|undefined;
 beforeAll(async()=>{
 original=process.env.POSTGRES_URL;
 if(!original)throw new Error('POSTGRES_URL required');
 admin=new Pool({connectionString:original});
 await admin.query(`CREATE SCHEMA "${schema}"`);
 const url=new URL(original);url.searchParams.set('options','-c search_path='+schema);
 process.env.POSTGRES_URL=url.toString();
 await runPostgresMigrations({pool:getPostgresPool()});
 });
 afterAll(async()=>{
 await closePostgresPool();
 if(admin){await admin.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);await admin.end();}
 if(original)process.env.POSTGRES_URL=original;else delete process.env.POSTGRES_URL;
 });
 it('consumes a challenge once under concurrent verification and enforces attempt limits',async()=>{
 const otp=new PostgresOtpRepository();
 await otp.create({phone:'6000000001',otp:'123456',type:'login',expiresAt:new Date(Date.now()+60000)});
 const outcomes=await Promise.all(Array.from({length:5},()=>otp.consume('6000000001','login','123456')));
 expect(outcomes.filter(x=>x==='verified')).toHaveLength(1);
 await otp.create({phone:'6000000001',otp:'123456',type:'verification',expiresAt:new Date(Date.now()+60000)});
 for(let i=0;i<3;i++)expect(await otp.consume('6000000001','verification','000000')).toBe('invalid');
 expect(await otp.consume('6000000001','verification','123456')).toBe('exhausted');
 });
 it('completes registration atomically and rejects duplicate completion',async()=>{
 const pending=new PendingRegistrationRepository();
 const id=await pending.create({name:'Synthetic',email:'REGISTRATION@EXAMPLE.INVALID',phone:'6000000002',passwordHash:'synthetic',expiresAt:new Date(Date.now()+60000),addresses:[]});
 await new PostgresOtpRepository().create({phone:'6000000002',otp:'123456',type:'verification',expiresAt:new Date(Date.now()+60000)});
 expect((await completeRegistration(id,'6000000002','000000')).valid).toBe(false);
 const result=await completeRegistration(id,'6000000002','123456');
 expect(result.valid).toBe(true);
 if(result.valid){expect(result.user.mobileVerified).toBe(true);expect(result.user.passwordHash).toBeUndefined();}
 expect(await pending.findById(id)).toBeNull();
 expect((await completeRegistration(id,'6000000002','123456')).valid).toBe(false);
 });
 it('links Google identities once during concurrent account resolution and rejects deleted users',async()=>{
 const users=new IdentityRepository();const user=await users.create({phone:'6000000003',email:'oauth@example.invalid'});
 const claims={providerId:randomUUID(),email:'oauth@example.invalid',emailVerified:true};
 const results=await Promise.all([resolveVerifiedGoogleAccount(claims),resolveVerifiedGoogleAccount(claims)]);
 expect(results.map(x=>x.state)).toEqual(['existing','existing']);
 expect((await users.findById(user._id))!.oauthProviders).toHaveLength(1);
 await users.update(user._id,{isDeleted:true});
 expect((await resolveVerifiedGoogleAccount(claims)).state).toBe('deleted');
 });
});
