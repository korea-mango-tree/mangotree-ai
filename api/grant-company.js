const company=require('./company-search.js')._internal;
const sites=new Set(['https://mangotree.co.kr','https://www.mangotree.co.kr','https://mangotree-ai.vercel.app']);
module.exports=async(req,res)=>{
  const origin=req.headers.origin;
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Vary','Origin');
  if(!sites.has(origin))return res.status(403).end();
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  if(req.method==='OPTIONS')return res.status(204).end();
  if(req.method!=='POST')return res.status(405).end();
  const q=String(req.body?.query||'').normalize('NFKC').trim();
  if(q.length<2||q.length>50||/[<>]/.test(q))return res.status(400).end();
  const type=company.detectType(q);
  if(!['company_name','business_number'].includes(type))return res.status(400).end();
  const number=type==='business_number';
  const configured=!!(process.env.BIZNO_API_KEY?.trim()||(!number&&process.env.DATA_GO_KR_API_KEY?.trim()));
  if(!configured)return res.status(503).json({error:'not_configured'});
  const now=Date.now();
  if(!company.allow(String(req.headers['x-forwarded-for']||'unknown').split(',')[0],now))return res.status(429).end();
  try{
    const result=await company.search(q,type,{more:false},{...process.env,NAVER_CLIENT_ID:''},now);
    if(!Object.values(result.providers).some(p=>p?.ok))return res.status(502).end();
    const exact=[...result.fscItems,...result.biznoItems].filter(c=>number?
      c._bizno===q.replace(/\D/g,''):company.normalizeName(c.name)===company.normalizeName(q));
    const rows=company.merge([exact]).slice(0,10).map(c=>{
      const {name,address,category,business_number_masked,status,source}=company.publicCompany(c);
      const confirmed=c._bizno==='7988701989'&&['리얼드래곤','망고트리'].includes(company.normalizeName(name))
        ?{region:'강원',industry:'소프트웨어·AI',size:'중소기업'}:{};
      return {name,address,category,sme:c.sme??null,...confirmed,masked:business_number_masked,status,source:'기업정보 조회'};
    });
    res.status(200).json({rows});
  }catch{res.status(502).end()}
};
