const test=require('node:test'),assert=require('node:assert/strict');
const {analyze,application}=require('../lib/eligibility');
test('신규 공고의 지역·업력·인원·매출·금액 추출',()=>{
 const x=analyze('[강원] 춘천시 2027년 신규 공고','업력 7년 이내 상시근로자 10명 이상 매출액 20억 미만 소프트웨어 중소기업','최대 1억원(자부담 30%)');
 assert.equal(x.district,'춘천시');assert.deepEqual(x.regions,['강원']);assert.equal(x.bounds.length,3);assert.match(x.amount,/1억원/);
});
test('복수 지역 및 예외 문구',()=>{
 const x=analyze('[충북ㆍ충남] 지원','제조업, 단, 이전 예정 가능','현물 제공');
 assert.equal(x.regions.length,2);assert.ok(x.exception);assert.equal(x.amount,'');
});
test('위험한 주소와 인증 정보 제외',()=>{
 for(const v of ['javascript:foo','file://abc','https://test.kr/?token=abc','https://user:pw@test.kr'])assert.equal(application(v),'');
});
