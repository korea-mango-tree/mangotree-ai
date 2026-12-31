;(()=>{
 function mount(){
   const form=document.querySelector('form#fregisterform, form[name=fregisterform]');
   if(!form||document.getElementById('mt-company-lookup')||form.querySelector('[name=w]')?.value==='u')return;
   const box=document.createElement('section');box.id='mt-company-lookup';
   box.style.cssText='padding:20px;background:#f1f7f4;border-radius:16px;margin:16px 0;line-height:1.6;color:#173d36;text-align:left;box-sizing:border-box';
   box.innerHTML='<label for="mt-company-name" style="font-weight:bold;font-size:16px">기업명 (선택)</label><div style="display:flex;gap:6px;margin:10px 0"><input id="mt-company-name" maxlength="50" autocomplete="off" placeholder="기업명 또는 사업자번호" style="min-width:0;flex:1;font-size:16px;padding:10px;border:1px solid #8fa8a0;border-radius:8px;background:white;color:#132b30"><button type="button" style="flex:none;background:#123f35;border:0;border-radius:8px;color:white;padding:10px 16px;cursor:pointer">조회</button></div><small>조회 시 상호·번호가 기업정보 제공처에 전송됩니다. 선택한 상호는 회원 정보에 저장되지 않습니다.</small><div role="status"></div>';
   form.before(box);
   const q=box.querySelector('input'),out=box.querySelector('[role=status]'),btn=box.querySelector('button');
   let serial=0;
   q.oninput=()=>{serial++;out.replaceChildren();btn.disabled=false};
   q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();btn.click()}};
   btn.onclick=async()=>{
     const value=q.value.trim(),ticket=++serial;
     if(value.length<2||(/^[\d -]+$/.test(value)&&value.replace(/\D/g,'').length!==10)){out.textContent='기업명 2자 이상 또는 사업자번호 10자리를 입력하세요.';return}
     btn.disabled=true;out.textContent='조회 중…';
     try{
       const r=await fetch('https://mangotree-ai.vercel.app/api/grant-company',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:value}),credentials:'omit',signal:AbortSignal.timeout(14000)});
       if(!r.ok)throw Error();
       const {rows}=await r.json();if(ticket!==serial)return;
       out.textContent=rows.length?'사업자 정보와 일치하는 기업을 선택해주세요.':'조회 결과가 없습니다. 기업명을 직접 입력할 수 있습니다.';
       for(const row of rows){
         const b=document.createElement('button');b.type='button';
         b.style.cssText='display:block;width:100%;margin-top:6px;padding:12px;border:1px solid #c3d9d3;border-radius:10px;background:white;color:#132b30;text-align:left;white-space:normal;cursor:pointer';
         b.textContent=[row.name,row.masked,row.status].filter(Boolean).join(' · ');
         b.onclick=()=>{q.value=row.name;out.textContent='기업명이 입력되었습니다.'};out.append(b);
       }
     }catch{if(ticket===serial)out.textContent='기업 조회에 실패했습니다. 직접 입력하거나 다시 시도하세요.'}
     finally{if(ticket===serial)btn.disabled=false}
   };
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
