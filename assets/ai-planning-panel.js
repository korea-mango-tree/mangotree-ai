(()=>{const links=[...document.querySelectorAll('.nav-ai')];if(!links.length)return;const desktop=matchMedia('(min-width:1025px) and (hover:hover) and (pointer:fine)');const url=links[0].href;let dialog,opener;
function close(){if(dialog?.open)dialog.close();}
function create(){dialog=document.createElement('dialog');dialog.className='ai-planning-panel';dialog.setAttribute('aria-labelledby','aiPanelTitle');dialog.innerHTML='<div class="ai-panel-head"><strong id="aiPanelTitle">망고트리 AI 기획</strong><a target="_blank" rel="noopener noreferrer">새 창 ↗</a><button type="button" aria-label="AI 기획 닫기">×</button></div><iframe title="망고트리 AI 기획 채팅" referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="ai-panel-help">로그인이 필요하거나 화면이 열리지 않으면 <a target="_blank" rel="noopener noreferrer">새 창에서 계속하기 ↗</a></p>';dialog.querySelectorAll('a').forEach(a=>a.href=url);dialog.querySelector('iframe').src=url;dialog.querySelector('button').addEventListener('click',close);dialog.addEventListener('close',()=>opener?.focus());document.body.append(dialog);}

const origin='https://page-writer-six.vercel.app';
 const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10);
 function classify(text){
   const dates=(text.match(/20\d\d[-./]?\d\d[-./]?\d\d/g)||[]).map(x=>x.replace(/\D/g,''));
   const now=today().replaceAll('-','');
   if(dates.length!==2)return '기한 확인 필요';
   if(dates[1]<now)return '';
   return dates[0]>now?'접수 예정':'접수 기간 중';
 }
 function decide(x,p){
   const rule=x.rule,yes=[],need=[],no=[];
   if(!rule)return {group:'review',yes,need:['데이터 갱신 필요'],no,score:0};
   const phase=classify(x.period);
   if(!phase)no.push('접수 종료');
   if(phase==='기한 확인 필요')need.push('접수 여부·잔여 예산');
   const mismatch=rule.exception?need:no;
   if(rule.regions.length){
     if(!p.region)need.push('소재지 확인');
     else if(rule.regions.includes(p.region))yes.push('지역 '+p.region);
     else mismatch.push('대상 지역 '+rule.regions.join('·'));
   }
   if(rule.district){
     if(!p.district)need.push(rule.district+' 소재 여부');
     else if(p.district===rule.district)yes.push(rule.district);
     else mismatch.push('시군구 '+rule.district);
   }
   if(rule.size.length){
     if(!p.size)need.push('규모 '+rule.size.join('·'));
     else if(rule.size.includes(p.size)||(p.size==='소상공인'&&rule.size.includes('중소기업')))yes.push(p.size);
     else need.push('기업 구분 '+rule.size.join('·'));
   }
   for(const [key,n,op,evidence] of rule.bounds){
     if(p[key]===''){need.push(evidence);continue}
     const value=Number(p[key]);
     const ok=({이상:value>=n,초과:value>n,미만:value<n,이하:value<=n,이내:value<=n})[op];
     if(ok)yes.push(evidence);else mismatch.push(evidence+' 기준일 확인');
   }
   const direct=rule.industry.includes(p.industry);
   if(direct)yes.push(p.industry);
   else if(rule.industry.length)need.push('대상 업종 '+rule.industry.join('·'));
   const hay=(x.title+' '+x.target).toLowerCase();
   const hits=p.products.toLowerCase().split(/[,\s]+/).filter(v=>v.length>=2&&hay.includes(v));
   if(hits.length)yes.push('관련어 '+hits.join('·'));
   if(rule.exception)need.push('예외·우대 조건');
   if(x.partial)need.push('요약 범위 외 조건');
   if(/예비창업자|특허|인증|컨소시엄|입주기업|수출실적|선정기업|연구기관|소재지 이전|청년|여성기업|장애인기업|사회적기업|마을기업|근로자 본인|재직자|비영리|협동조합|농업법인|사업자등록이 없는/.test(x.target))need.push('별도 자격·증빙');
   if(!yes.length)need.push('대조할 기업 조건 부족');
   const specific=direct||hits.length||rule.bounds.length||rule.district;
   if(!specific)need.push('세부 사업 대상');
   const group=no.length?'exclude':phase==='접수 예정'?'soon':need.length?'review':'likely';
   return {group,yes,no,need,score:yes.length+Number(direct)*6+hits.length*4+(phase==='접수 기간 중'?3:0)};
 }

let generation=0, active, ready=false, linked=false;
const current=id=>dialog?.open&&generation===id;
async function company(){
 const res=await fetch('/ai/grant-profile.php',{cache:'no-store',credentials:'same-origin'});
 if(!res.ok)throw Error();
 const {signedIn,profile}=await res.json();
 return signedIn&&profile?.name?profile:null;
}
function connect(){
 if(!dialog?.open||!active||!ready||linked)return;
 const fields=[active.name,active.region,active.industry,active.size].map(v=>String(v||''));
 dialog.querySelector('iframe').contentWindow.postMessage({type:'mtree-company',fields},origin);
}
function more(box,label){
 const a=document.createElement('a');a.textContent=label;a.href='/ai/grants.html#matcher';a.target='_blank';a.rel='noopener noreferrer';box.append(a);
}
async function showCompany(){
 const id=++generation;
 const box=dialog.querySelector('.ai-panel-help');
 box.textContent='AI 기획 상담';
 const profile=await company().catch(()=>null);
 if(!current(id)||!profile)return;
 active=profile;connect();
 box.style.cssText='padding:10px 14px;max-height:24dvh;overflow:auto;flex:none;background:#f7f7f5;color:#191919;font-size:13px';
 box.textContent='맞춤 지원사업을 찾고 있습니다…';
 try{
  const r=await fetch('https://mangotree-ai.vercel.app/api/bizinfo',{credentials:'omit',signal:AbortSignal.timeout(25000)});
  if(!r.ok)throw Error();
  const data=await r.json();
  if(!(Math.abs(Date.now()-Date.parse(data.updated))<600000))throw Error();
  if(!current(id))return;
  const rows=data.rows.filter(x=>/^PBLN_\d+$/.test(x.id)&&classify(x.period)==='접수 기간 중')
    .map(x=>({x,...decide(x,{products:'',staff:'',years:'',sales:'',...profile})}))
    .filter(v=>v.group==='likely').sort((a,b)=>b.score-a.score||a.x.period.slice(-10).localeCompare(b.x.period.slice(-10)));
  box.textContent='';
  const header=document.createElement('div');header.style.cssText='display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:700';
  header.textContent=rows.length?'맞춤 지원사업 · 일치 후보 '+rows.length+'건':'현재 일치 후보가 없습니다';
  more(header,rows.length?'전체 보기 ↗':'추가 조건 확인 ↗');box.append(header);
  for(const {x} of rows.slice(0,3)){
   const a=document.createElement('a');a.href='/ai/grants.html#grant='+x.id;a.target='_blank';a.rel='noopener noreferrer';
   a.style.cssText='display:flex;gap:8px;align-items:center;padding:7px 0;text-decoration:none;color:#191919;border-top:1px solid #e2e2e2';
   const date=document.createElement('b');date.textContent=x.period.slice(-5).replace('-','.')+'까지';date.style.cssText='white-space:nowrap;background:#fee500;border-radius:5px;padding:2px 5px;font-size:12px';
   const title=document.createElement('span');title.textContent=x.title;title.title=x.title;title.style.cssText='white-space:nowrap;text-overflow:ellipsis;overflow:hidden';
   a.append(date,title);box.append(a);
  }
 }catch{
  if(current(id)){box.textContent='공고 조회가 지연됩니다. ';more(box,'맞춤 조회 ↗')}
 }
}
window.addEventListener('message',e=>{
 if(!dialog?.open||e.origin!==origin||e.source!==dialog.querySelector('iframe').contentWindow)return;
 if(e.data?.type==='mtree-ready'){ready=true;connect()}
 if(e.data?.type==='mtree-linked')linked=true;
 if(e.data?.type==='mtree-unlink'){
   generation++;active=null;dialog.querySelector('.ai-panel-help').textContent='기업 연결이 해제되었습니다.';
 }
});
async function verify(){
 const id=generation;
 if(!dialog?.open||!active)return;
 const latest=await company().catch(()=>null);
 if(current(id)&&JSON.stringify(latest)!==JSON.stringify(active))close();
}
window.addEventListener('focus',verify);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)verify()});
links.forEach(a=>a.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||new URL(url).origin!==origin)return;
 e.preventDefault();opener=a;
 if(!dialog){
  ready=linked=false;active=null;
  create();
  dialog.querySelector('iframe').addEventListener('load',()=>{ready=true;connect()});
  const timer=setInterval(verify,30000);
  dialog.addEventListener('close',()=>{
   generation++;
   clearInterval(timer);active=null;dialog.remove();dialog=null;
  });
 }
 dialog.style.cssText=desktop.matches?'':'inset:0;margin:auto;width:100vw;max-width:100vw;height:100dvh;border-radius:0';
 dialog.showModal();dialog.querySelector('button').focus();showCompany();
}));
window.addEventListener('pagehide',close);
})();
