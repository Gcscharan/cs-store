import { identityDifferences } from '../reconcileIdentity';
import { ObjectId } from 'bson';
describe('identity reconciliation',()=>{
 it('compares legacy IDs and money representations and detects changed address order',()=>{
 const id=new ObjectId();
 expect(identityDifferences({_id:id,totalSpent:12.5},{_id:String(id),totalSpent:'12.5'})).toEqual([]);
 expect(identityDifferences({addresses:[{_id:'a'},{_id:'b'}]},{addresses:[{_id:'b'},{_id:'a'}]})).toEqual(['addresses']);
 });
 it('reports changed password hashes and missing fields without returning values',()=>{
 expect(identityDifferences({passwordHash:'source',mobileVerified:false},{passwordHash:'changed'})).toEqual(['passwordHash','mobileVerified']);
 });
});
