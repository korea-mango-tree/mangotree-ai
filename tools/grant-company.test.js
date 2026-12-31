const test=require('node:test'),assert=require('node:assert/strict');
const api=require('../api/grant-company.js'),company=require('../api/company-search.js')._internal;
test('정확한 번호만 반환하고 전체 번호 및 키를 숨긴다',async()=>{
 const prev=process.env.BIZNO_API_KEY, search=company.search;
 try{
  process.env.BIZNO_API_KEY='fixture';
  const res={setHeader(){},status(n){this.code=n;return this},json(v){this.body=v},end(){}};
  const req={headers:{origin:'https://mangotree.co.kr'},method:'POST',body:{query:'1234567890'}};
  company.search=async()=>({providers:{bizno:{ok:true}},fscItems:[],biznoItems:['1234567890','1234567891'].map((n,i)=>({name:'가상기업',_bizno:n,status:i?'폐업자':'계속사업자',sources:['BIZNO']}))});
  await api(req,res);assert.equal(res.code,200);assert.equal(res.body.rows.length,1);
  assert.doesNotMatch(JSON.stringify(res.body),/1234567890|fixture/);
  req.body.query='가상기업';await api(req,res);assert.equal(res.body.rows.length,2);assert.equal(res.body.rows[1].status,'폐업자');
  req.headers.origin='https://example.org';await api(req,res);assert.equal(res.code,403);
 }finally{company.search=search;if(prev===undefined)delete process.env.BIZNO_API_KEY;else process.env.BIZNO_API_KEY=prev}
});
