const args=new URLSearchParams(location.search),id=args.get('id');
const main=document.querySelector('main'),status=document.querySelector('span'),zoom=document.querySelector('button');
zoom.onclick=()=>{zoom.textContent=main.classList.toggle('zoom')?'－ 너비 맞춤':'＋ 확대'};
async function download(){
 if(!/^PBLN_\d{15}$/.test(id))throw Error();
 const query=new URLSearchParams({id,format:'file',name:(args.get('name')||'').slice(0,180),rev:args.get('rev')||''});
 let bytes,start=0;
 do{
  query.set('offset',start);
  const r=await fetch('https://mangotree-ai.vercel.app/api/grant-viewer?'+query,{credentials:'omit',signal:AbortSignal.timeout(32000)});
  const size=Number(r.headers.get('X-Document-Size'));
  if(!r.ok||!size||size>24000000)throw Error();
  if(!bytes)bytes=new Uint8Array(size);
  const chunk=new Uint8Array(await r.arrayBuffer());
  if(size!==bytes.length||chunk.length!==Math.min(size-start,4000000))throw Error();
  bytes.set(chunk,start);start+=chunk.length;
  if(start<size)status.textContent='공고문 다운로드 '+Math.round(start/size*100)+'%';
 }while(start<bytes.length);
 return bytes;
}
async function image(section,blob){
 const url=URL.createObjectURL(blob);
 try{
  const img=new Image();img.alt=section.getAttribute('aria-label');img.src=url;
  await img.decode();section.append(img);
 }finally{URL.revokeObjectURL(url)}
}
function failed(){
 document.body.ariaBusy='false';status.textContent='미리보기가 어렵습니다. 원문·첨부를 확인하세요.';
 parent.postMessage({type:'notice-error',id},location.origin);
}
async function run(){
 const data=await download();
 let count=1,draw,format;
 if(data[0]===37){
  format='PDF';status.textContent='PDF를 여는 중…';
  const pdf=await import('./pdf.js');pdf.GlobalWorkerOptions.workerSrc=new URL('worker.js',location.href).href;
  const doc=await pdf.getDocument({data,isEvalSupported:false,useSystemFonts:true,enableXfa:false}).promise;
  count=doc.numPages;
  draw=async (section,i)=>{
   const page=await doc.getPage(i+1);
   const base=page.getViewport({scale:1});
   const viewport=page.getViewport({scale:Math.min(1600/base.width,2600/base.height)});
   const canvas=document.createElement('canvas');canvas.width=viewport.width;canvas.height=viewport.height;
   await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport}).promise;
   section.append(canvas);page.cleanup();
  };
 }else if(data[0]===80||data[0]===208){
  format=data[0]===80?'HWPX':'HWP';status.textContent='한글 문서를 변환하는 중…';
  const h=await import('./hwp.js');
  const res=await fetch('hwp.bin');
  const wasm=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  await h.default({module_or_path:wasm});
  const doc=new h.HwpDocument(data);
  count=doc.pageCount();
  draw=(section,i)=>image(section,new Blob([doc.renderPageSvg(i)],{type:'image/svg+xml'}));
 }else{
  format='이미지';draw=section=>image(section,new Blob([data],{type:data[0]===137?'image/png':'image/jpeg'}));
 }
 if(!count||count>1500)throw Error();
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting)continue;
   observer.unobserve(target);
   draw(target,Number(target.dataset.index)).then(()=>target.style.aspectRatio="auto").catch(()=>{target.textContent='이 페이지는 원문에서 확인해 주세요.'});
  }
 },{rootMargin:'650px'});
 for(let i=0;i<count;i++){
  const page=document.createElement('section');page.dataset.index=i;page.setAttribute('aria-label',(i+1)+'쪽');
  main.append(page);
  if(!i)await draw(page,i);
  else{page.style.aspectRatio='1 / 1.414';observer.observe(page)}
 }
 document.body.ariaBusy='false';zoom.hidden=false;status.textContent=format+' · 총 '+count+'쪽';
 parent.postMessage({type:'notice-loaded',id},location.origin);
}
run().catch(failed);
