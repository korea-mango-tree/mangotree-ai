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
  if(req.query.format==='file'){
   const files=[];
   for(const tag of s.match(/<a\s+[^>]{0,4096}href="\/cmm\/fms\/fileDown\.do\?[^>]+>/gi)||[]){
    const path=tag.match(/href="([^"]+)"/)?.[1].replaceAll('&amp;','&');
    const title=tag.match(/title="첨부파일 (.+?\.(?:pdf|hwpx?|png|jpe?g)) 다운로드"/i)?.[1];
    if(!title||!/^\/cmm\/fms\/fileDown\.do\?atchFileId=FILE_\d+&fileSn=\d+&downloadToken=[\w.%=-]+$/.test(path))continue;
    let score=/공고|모집안내|사업안내/.test(title)?40:0;
    if(!score&&/신청서식|신청양식|사업계획서 양식|시장동향/.test(title))continue;
    if(/\.pdf$/i.test(title))score+=3;
    if(title===req.query.name)score+=100;
    files.push({score,path});
   }
   if(!files.length)return res.status(404).end();
   const file=await fetch('https://www.bizinfo.go.kr'+files.sort((a,b)=>b.score-a.score)[0].path,{signal:AbortSignal.timeout(19000),redirect:'error'});
   if(!file.ok)return res.status(502).end();
   const parts=[];let size=0;
   for await(const chunk of file.body){
    size+=chunk.length;if(size>24000000)return res.status(413).end();
    parts.push(chunk);
   }
   const bytes=Buffer.concat(parts);
   if(!/^(255044462d|504b0304|d0cf11e0|89504e47|ffd8ff)/.test(bytes.subarray(0,5).toString('hex')))return res.status(422).end();
   const offset=Number(req.query.offset||0);
   if(!Number.isSafeInteger(offset)||offset<0||offset>=size||offset%4000000)return res.status(400).end();
   res.setHeader('Cache-Control','public, max-age=600, s-maxage=1800');
   res.setHeader('Content-Type','application/octet-stream');
   res.setHeader('X-Content-Type-Options','nosniff');
   res.setHeader('Content-Disposition','attachment; filename="notice.bin"');
   res.setHeader('Access-Control-Expose-Headers','X-Document-Size');
   res.setHeader('X-Document-Size',String(size));
   return res.end(bytes.subarray(offset,offset+4000000));
  }
  const m=s.match(/fileLoad\('\/webapp\/upload(\/bizinfo\/file\/\d{4}\/\d{2}\/?)'\s*\+\s*'\/'\s*\+\s*'([\w-]+\.(pdf|hwpx?|docx?|jpg|png))',\s*'([^'<>]{1,250})'/i);
  if(!m)return res.status(404).end();
  const viewer='https://www.bizinfo.go.kr/DG_viewer/viewer/document/docviewer.do?filepath='+m[1]+'/'+m[2]+'&viewerSelect=image&fileext='+m[3]+'&filename='+encodeURIComponent(m[4]);
  res.setHeader('Cache-Control','public, max-age=120, s-maxage=600');
  return res.json({viewer});
 }catch{return res.status(502).end()}
};


