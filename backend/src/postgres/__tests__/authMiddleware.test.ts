import jwt from 'jsonwebtoken';
import { authenticateToken } from '../../middleware/auth';
import { clearMongoIdentityFixtures, registerMongoIdentityFixture } from '../../../tests/helpers/mongoIdentityFixtureStore';
jest.mock('../../config/redis',()=>({default:{get:jest.fn().mockResolvedValue(null)}}));
jest.mock('../../utils/logger',()=>({logger:{info:jest.fn(),error:jest.fn(),warn:jest.fn()}}));
describe('Authentication middleware with isolated identity fixtures',()=>{
 const id='64b000000000000000000001';
 async function run(user:any){
 process.env.JWT_SECRET='synthetic-secret';
 if(user) registerMongoIdentityFixture(user);
 const req:any={headers:{authorization:'Bearer '+jwt.sign({userId:id},'synthetic-secret')}};
 const res:any={status:jest.fn().mockReturnThis(),json:jest.fn().mockReturnThis()};const next=jest.fn();
 await authenticateToken(req,res,next);return {req,res,next};
 }
 beforeEach(()=>clearMongoIdentityFixtures());
 it('authenticates and exposes compatible identifiers',async()=>{
 const {req,next}=await run({_id:id,role:'customer',status:'active'});expect(next).toHaveBeenCalledTimes(1);expect(req.user.id).toBe(id);expect(req.userId).toBe(id);
 });
 it.each([{_id:id,isDeleted:true},{_id:id,deletedAt:new Date()},{_id:id,status:'suspended'}])('rejects unavailable accounts',async user=>{
 const {res,next}=await run(user);expect(res.status).toHaveBeenCalledWith(403);expect(next).not.toHaveBeenCalled();
 });
 it('rejects missing accounts',async()=>{const {res,next}=await run(null);expect(res.status).toHaveBeenCalledWith(404);expect(next).not.toHaveBeenCalled();});
});
