const sites=new Set(['https://mangotree.co.kr','https://www.mangotree.co.kr','https://mangotree-ai.vercel.app']);
module.exports=async(req,res)=>{
 const origin=req.headers.origin;
 if(!sites.has(origin))return res.status(403).end();
 res.setHeader('Access-Control-Allow-Origin',origin);
 res.setHeader('Vary','Origin');
 const id=req.query.id;
 if(req.method!=='GET'||typeof id!=='string'||!/^PBLN_\d{15}$/.test(id))return res.status(400).end();
 try{
  const r=await fetch('https://www.bizinfo.go.kr/sii/siia/selectSIIA200Detail.do?pblancId='+id,{signal:AbortSignal.timeout(8000),redirect:'error'});
  if(!r.ok)throw Error();
  const s=await r.text();
  const m=s.match(/fileLoad\('\/webapp\/upload(\/bizinfo\/file\/\d{4}\/\d{2}\/?)'\s*\+\s*'\/'\s*\+\s*'([\w-]+\.(pdf|hwpx?|docx?|jpg|png))',\s*'([^'<>]{1,250})'/i);
  if(!m)return res.status(404).end();
  const viewer='https://www.bizinfo.go.kr/DG_viewer/viewer/document/docviewer.do?filepath='+m[1]+'/'+m[2]+'&viewerSelect=image&fileext='+m[3]+'&filename='+encodeURIComponent(m[4]);
  res.setHeader('Cache-Control','public, max-age=120, s-maxage=600');
  return res.json({viewer});
 }catch{return res.status(502).end()}
};

