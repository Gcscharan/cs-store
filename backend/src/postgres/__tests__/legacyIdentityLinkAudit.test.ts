import { analyzeIdentityLinks, assertSafeIdentityAuditInvocation } from '../reconcileIdentity';

describe('legacy identity link audit',()=>{
 it('matches canonical IDs and only counts a phone mismatch',()=>{
  const report=analyzeIdentityLinks(
   [{id:'ABCDEF000000000000000001',phone:'9000000001'}],
   [{id:'abcdef000000000000000001',phone:'9000000002'}]
  );
  expect(report).toMatchObject({sourceCount:1,targetCount:1,idMatched:1,idMatchedPhoneMismatch:1,missingIdentity:0});
  expect(JSON.stringify(report)).not.toContain('900000000');
 });

 it('marks a single exact-phone match with a different ID as manual review, never as a link',()=>{
  const report=analyzeIdentityLinks(
   [{id:'mongo-id-1',phone:'9000000001'}],
   [{id:'pg-id-1',phone:'9000000001'}]
  );
  expect(report.uniquePhoneCandidateIdMismatch).toBe(1);
  expect(report.idMatched).toBe(0);
  expect(report.missingIdentity).toBe(0);
 });

 it('counts ambiguous phones, duplicate groups and unmatched identities without exposing identifiers',()=>{
  const secretPhone='9000000001';
  const report=analyzeIdentityLinks(
   [{id:'mongo-id-1',phone:secretPhone},{id:'mongo-id-2',phone:secretPhone},{id:'mongo-id-3',phone:'9000000003'}],
   [{id:'pg-id-1',phone:secretPhone},{id:'pg-id-2',phone:secretPhone},{id:'pg-id-3',phone:'9000000004'}]
  );
  expect(report).toMatchObject({
   ambiguousPhoneIdMatches:2,
   missingIdentity:1,
   duplicateSourcePhoneGroups:1,
   duplicateTargetPhoneGroups:1,
   targetOnly:3,
  });
  expect(JSON.stringify(report)).not.toContain(secretPhone);
  expect(JSON.stringify(report)).not.toContain('mongo-id');
  expect(JSON.stringify(report)).not.toContain('pg-id');
 });

 it('reports missing IDs instead of guessing identity from absent keys',()=>{
  const report=analyzeIdentityLinks([{id:'',phone:'9000000001'}],[{id:'pg-1',phone:'9000000001'}]);
  expect(report.sourceWithoutId).toBe(1);
  expect(report.uniquePhoneCandidateIdMismatch).toBe(0);
 });
});

describe('identity audit CLI safety',()=>{
 const safeEnv={NODE_ENV:'test',IDENTITY_RECONCILIATION_READ_ONLY:'true',POSTGRES_URL:'postgres://tester:secret@127.0.0.1:5432/vyaparasetu_test_phase3'};
 it('requires the explicit read-only flag and explicit read-only environment',()=>{
  expect(()=>assertSafeIdentityAuditInvocation([],safeEnv)).toThrow('Explicit --read-only-audit flag required');
  expect(()=>assertSafeIdentityAuditInvocation(['--read-only-audit'],{...safeEnv,IDENTITY_RECONCILIATION_READ_ONLY:'false'})).toThrow('IDENTITY_RECONCILIATION_READ_ONLY=true is required');
 });
 it.each([
  ['remote host','postgres://tester:secret@db.example:5432/vyaparasetu_test_phase3'],
  ['non-test database','postgres://tester:secret@127.0.0.1:5432/vyaparasetu'],
 ])('rejects %s',(_label,url)=>{
  expect(()=>assertSafeIdentityAuditInvocation(['--read-only-audit'],{...safeEnv,POSTGRES_URL:url})).toThrow();
 });
 it('allows only explicit loopback disposable test URLs',()=>{
  expect(()=>assertSafeIdentityAuditInvocation(['--read-only-audit'],safeEnv)).not.toThrow();
 });
});
