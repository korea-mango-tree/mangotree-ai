(()=>{const links=[...document.querySelectorAll('.nav-ai')];if(!links.length)return;const desktop=matchMedia('(min-width:1025px) and (hover:hover) and (pointer:fine)');const url=links[0].href;let dialog,opener;
function close(){if(dialog?.open)dialog.close();}
function create(){dialog=document.createElement('dialog');dialog.className='ai-planning-panel';dialog.setAttribute('aria-labelledby','aiPanelTitle');dialog.innerHTML='<div class="ai-panel-head"><strong id="aiPanelTitle">망고트리 AI 기획</strong><a target="_blank" rel="noopener noreferrer">새 창 ↗</a><button type="button" aria-label="AI 기획 닫기">×</button></div><iframe title="망고트리 AI 기획 채팅" referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="ai-panel-help">로그인이 필요하거나 화면이 열리지 않으면 <a target="_blank" rel="noopener noreferrer">새 창에서 계속하기 ↗</a></p>';dialog.querySelectorAll('a').forEach(a=>a.href=url);dialog.querySelector('iframe').src=url;dialog.querySelector('button').addEventListener('click',close);dialog.addEventListener('close',()=>opener?.focus());document.body.append(dialog);}

const origin='https://page-writer-six.vercel.app';
let generation=0;
async function company(){
 const res=await fetch('/ai/grant-profile.php',{cache:'no-store',credentials:'same-origin'});
 if(!res.ok)return;
 const {signedIn,profile:p}=await res.json();
 if(signedIn&&p?.name)return [p.name,p.region,p.industry,p.size].map(v=>String(v||''));
}
async function showCompany(){
 const id=++generation;
 const box=dialog.querySelector('.ai-panel-help');
 box.textContent='AI 기획 상담';
 const fields=await company().catch(()=>null);
 if(!fields||id!==generation||!dialog.open)return;
 const button=document.createElement('button');
 button.type='button';button.textContent='기획에 연결';
 button.style.cssText='background:#fee500;color:#191919;border:0;padding:9px 12px;border-radius:10px;font-weight:700;cursor:pointer';
 box.replaceChildren(document.createTextNode(fields.filter(Boolean).join(' · ')+' '),button);
 button.onclick=async()=>{
   const latest=await company().catch(()=>null);
   if(id!==generation||!dialog.open)return;
   if(JSON.stringify(fields)!==JSON.stringify(latest)){box.textContent='로그인 정보를 다시 확인하세요.';return}
   dialog.querySelector('iframe').contentWindow.postMessage({type:'mtree-company',fields},origin);
   button.textContent='연결 재시도';
 };
}
window.addEventListener('message',e=>{
 if(dialog?.open&&e.origin===origin&&e.source===dialog.querySelector('iframe').contentWindow&&e.data?.type==='mtree-linked'){
  dialog.dataset.linked='1';dialog.querySelector('.ai-panel-help').textContent='기업정보를 기획에 반영합니다. 창을 닫으면 연결이 종료됩니다.';
 }
});
links.forEach(a=>a.addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||new URL(url).origin!==origin)return;
 e.preventDefault();opener=a;
 if(!dialog){
  create();
  dialog.addEventListener('close',()=>{
   generation++;
   if(dialog.dataset.linked){dialog.remove();dialog=null}
  });
 }
 dialog.style.cssText=desktop.matches?'':'inset:0;margin:auto;width:100vw;max-width:100vw;height:100dvh;border-radius:0';
 dialog.showModal();dialog.querySelector('button').focus();showCompany();
}));
window.addEventListener('pagehide',close);
})();
