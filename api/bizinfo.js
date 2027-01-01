const {analyze,application}=require('../lib/eligibility');
const origins = new Set(['https://mangotree.co.kr','https://www.mangotree.co.kr','https://mangotree-ai.vercel.app']);
let shared;
function plain(value, max=180) {
  return String(value || '').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim().slice(0,max);
}
async function collect(key) {
  const signal = AbortSignal.timeout(18000);
  async function page(index) {
    const url = new URL('https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do');
    url.search = new URLSearchParams({crtfcKey:key,dataType:'json',pageUnit:500,pageIndex:index});
    const response = await fetch(url,{signal,redirect:'error'});
    if(!response.ok) throw Error();
    const {jsonArray} = await response.json();
    if(!Array.isArray(jsonArray) || !jsonArray.length) throw Error();
    return jsonArray;
  }
  const first = await page(1);
  const total = Number(first[0].totCnt);
  if(!Number.isInteger(total)||total<1||total>4000) throw Error();
  const rest = await Promise.all(Array.from({length:Math.ceil(total/500)-1},(_,i)=>page(i+2)));
  const rows = first.concat(...rest).map(x=>{
    if(!/^PBLN_\d+$/.test(x.pblancId)||!x.pblancNm) throw Error();
    const parts=plain(x.bsnsSumryCn,30000).split('☞');
    const target=plain(parts[1]||x.trgetNm,15000);
    const support=plain(parts.slice(2).join(' · '),15000);
    const rule=analyze(x.pblancNm,target,support);
    return {id:x.pblancId,revision:plain(x.updtPnttm,25),title:plain(x.pblancNm,300),period:plain(x.reqstBeginEndDe),
      area:plain(x.pldirSportRealmLclasCodeNm),org:plain(x.jrsdInsttNm),
      target,support,overview:parts.length>1?parts[0]:plain(x.bsnsSumryCn,15000),tags:plain(x.hashtags),
      rule,apply:application(x.rceptEngnHmpgUrl),method:plain(x.reqstMthPapersCn,3000),
      agency:plain(x.excInsttNm),contact:plain(x.refrncNm,600),file:plain(x.printFileNm),
      subarea:plain(x.pldirSportRealmMlsfcCodeNm),
      created:plain(x.creatPnttm,20),partial:parts.length!==3||target.length>1400||support.length>720};
  });
  if(new Set(rows.map(x=>x.id)).size!==total || rows.length!==total) throw Error();
  return {updated:new Date().toISOString(),rows};
}
module.exports=async function(req,res){
  const origin=req.headers.origin;
  res.setHeader('Vary','Origin');
  res.setHeader('Cache-Control','no-store');
  if(origin && !origins.has(origin)) return res.status(403).end();
  if(origin) res.setHeader('Access-Control-Allow-Origin',origin);
  if(req.method==='OPTIONS'){res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');return res.status(204).end()}
  if(req.method!=='GET') return res.status(405).end();
  const key=process.env.BIZINFO_API_KEY?.trim();
  if(!key) return res.status(503).json({error:'not_configured'});
  try {
    if(!shared) shared=collect(key).finally(()=>{shared=null});
    const result=await shared;
    res.setHeader('Cache-Control','public, max-age=0, s-maxage=60');
    return res.status(200).json(result);
  } catch { return res.status(502).json({error:'source_unavailable'}); }
};
