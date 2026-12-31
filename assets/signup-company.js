;(()=>{
 const start=()=>{
   const form=document.querySelector('form#fregisterform, form[name=fregisterform]');
   if(!form||document.getElementById('mt-company-lookup')||form.querySelector('[name=provider]')?.value.toLowerCase()!=='kakao')return;
   document.body.classList.add('mt-member-ui');
   const terms=['agree','agree2'].map(key=>form.elements.namedItem(key)).filter(Boolean);
   const allTerms=form.querySelector('[name=chk_all]');
   terms.forEach((input,i)=>{
     input.required=true;
     const label=input.labels?.[0];
     if(label)label.textContent=i?'[필수] 개인정보 수집·이용 동의':'[필수] 회원가입 약관 동의';
     input.addEventListener('change',()=>{if(allTerms)allTerms.checked=terms.every(t=>t.checked);});
   });
   if(allTerms){
     if(allTerms.labels?.[0])allTerms.labels[0].textContent='필수 약관 모두 동의';
     allTerms.addEventListener('change',()=>terms.forEach(t=>{t.checked=allTerms.checked;}));
   }
   if(!form.querySelector('[name=mb_mailling]')){
     const opt=document.createElement('label');
     opt.style.cssText='display:flex;align-items:center;gap:9px;padding:12px 8px;margin:8px 0 16px;cursor:pointer;font-size:14px;color:#333;text-align:left';
     const email=document.createElement('input');
     email.type='checkbox';email.name='mb_mailling';email.value='1';
     email.style.cssText='appearance:auto;width:18px;height:18px;flex:none;accent-color:#191919';
     opt.append(email,'[선택] 망고트리 소식과 혜택 안내 이메일 수신 동의');
     const block=form.querySelector('.all_agree');
     if(block)block.after(opt);else form.append(opt);
   }
   const root=form.closest('#register_member');
   if(root){
     root.style.cssText='max-width:720px;margin:20px auto;padding:12px;box-sizing:border-box;background:white;border-radius:18px';
     const title=document.createElement('h1');title.textContent='카카오 회원가입';title.style.cssText='font-size:24px;color:#161616;margin:12px 0';
     root.prepend(title);
   }
   const style=document.createElement('link');style.rel='stylesheet';style.href='/ai/assets/member-ui.css?v=43';document.head.append(style);
   const box=document.createElement('section');box.id='mt-company-lookup';
   box.style.cssText='padding:18px;margin:18px 0;background:#f5f0e6;border-radius:14px;color:#161616;line-height:1.65;text-align:left;box-sizing:border-box';
   form.prepend(box);
   const add=(parent,tag,text)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n};
   add(box,'strong','맞춤 지원사업 받기 (선택)');
   const row=add(box,'div','');row.style.cssText='display:flex;gap:6px';
   const q=add(row,'input','');q.type='search';q.placeholder='기업명 또는 사업자번호';q.setAttribute('aria-label',q.placeholder);q.maxLength=50;q.autocomplete='off';
   q.style.cssText='min-width:0;flex:1;padding:10px;border-radius:8px;border:1px solid #6b6458;font-size:16px';
   const btn=add(row,'button','조회');btn.type='button';btn.style.cssText='background:#161616;color:#fff;padding:10px 16px;border:0;border-radius:8px';
   const out=add(box,'div','');out.setAttribute('role','status');
   const hint=add(box,'small','검색어는 기업정보 제공처에 전송됩니다.');
   const options=add(box,'details','');options.hidden=true;
   const summary=add(options,'summary','');summary.style.cssText='cursor:pointer;padding:10px 0;font-weight:600';
   function select(label,values){
     const wrap=add(options,'label',label);wrap.style.cssText='display:block;margin:10px 0';
     const field=add(wrap,'select','');field.style.cssText='margin-left:8px;padding:10px;border-radius:8px;max-width:100%';
     field.add(new Option('선택',''));for(const v of values.split(' '))field.add(new Option(v,v));return field;
   }
   const region=select('사업장 소재지','서울 부산 대구 인천 광주 대전 울산 세종 경기 강원 충북 충남 전북 전남 경북 경남 제주');
   const industry=select('주 업종','소프트웨어·AI 식품·농축산 광고·콘텐츠 제조 유통·쇼핑몰 외식·음식점 관광·숙박 바이오·의료 건설 수산 기타');
   const size=select('기업 규모 (선택)','소상공인 중소기업 중견기업 대기업');
   add(options,'small','영업 중인 내 기업인지 확인하세요. 동의 시 상호·가린 사업자번호·영업 상태·소재지·업종·규모를 저장합니다.');
   function choose(c){
     selected=c;q.value=c.name;options.hidden=false;agree.checked=false;profile.value='';
     const address=(c.address||'').trim().replace(/^대한민국\s+/,'')
       .replace(/^충청([남북])/,'충$1').replace(/^경상([남북])/,'경$1').replace(/^전라([남북])/,'전$1');
     const category=(c.category||'').replace(/\s/g,'');
     const rules=[
       [/소프트웨어|프로그래밍|인공지능|시스템통합|정보기술/,'소프트웨어·AI'],
       [/음식점|외식|카페|커피전문/,'외식·음식점'],[/수산|어업|양식업/,'수산'],
       [/식품|농업|축산|농산|식료품/,'식품·농축산'],[/광고|콘텐츠|영상제작/,'광고·콘텐츠'],
       [/바이오|의료|의약/,'바이오·의료'],[/숙박|여행|관광/,'관광·숙박'],
       [/건설|건축공사/,'건설'],[/도매|소매|전자상거래|유통/,'유통·쇼핑몰'],[/제조/,'제조']
     ];
     region.value=address.slice(0,2)||c.region||'';
     industry.value=c.industry||rules.find(([re])=>re.test(category))?.[1]||'';
     size.value=c.size||(c.sme===true?'중소기업':'');
     options.open=!region.value||!industry.value;hint.hidden=true;label.hidden=false;
     row.style.display='none';out.textContent='';
     const change=add(out,'button',c.name+' · 변경');change.type='button';
     change.onclick=()=>{q.value='';q.oninput();q.focus()};
     sync();
   }
   const label=add(form,'div','');label.hidden=true;
   const submit=form.querySelector('#btn_submit,button[type=submit],input[type=submit]');
   if(submit)form.insertBefore(label,submit.parentElement===form?submit:submit.parentElement.closest('form > *'));
   const line=add(label,'label','');line.style.cssText='display:flex;gap:10px;align-items:center;padding:14px 0;cursor:pointer;color:#161616';
   const agree=add(line,'input','');agree.type='checkbox';agree.name='mtg_consent';agree.value='1';agree.style.cssText='width:21px;height:21px;flex:none;appearance:auto;accent-color:#161616';
   line.append('기업정보 저장 및 자동 매칭에 동의합니다 (선택)');
   const note=add(label,'small','');note.setAttribute('role','status');
   const token=add(form,'input','');token.type='hidden';token.name='mtg_token';
   const profile=add(form,'input','');profile.type='hidden';profile.name='mtg_profile';
   let selected=null,seq=0;
   const loadToken=async()=>{
     try{
       const r=await fetch('/ai/grant-profile.php',{cache:'no-store'});
       if(!r.ok)throw Error();
       token.value=(await r.json()).token;
     }catch{out.textContent='가입 인증을 불러오지 못했습니다. 새로고침해 주세요.'}
   };
   loadToken();
   function sync(){
     if(!selected)return;
     summary.textContent=[region.value||'소재지 선택',industry.value||'업종 선택',size.value].filter(Boolean).join(' · ')+'  〉 수정';
     profile.value=agree.checked?JSON.stringify({name:selected.name,masked:selected.masked||'',status:selected.status||'',region:region.value,industry:industry.value,size:size.value}):'';
     note.textContent=agree.checked?selected.name+' · 가입과 동시에 계정에 저장됩니다.':'미동의 시 기업정보 없이 가입합니다.';
   }
   for(const field of [agree,region,industry,size])field.addEventListener('change',sync);
   form.addEventListener('formdata',e=>{sync();e.formData.set('mtg_profile',profile.value)});
   q.oninput=()=>{seq++;selected=null;out.replaceChildren();options.hidden=label.hidden=true;row.style.display='flex';hint.hidden=false;agree.checked=false;profile.value='';btn.disabled=false};
   q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();btn.click()}};
   btn.onclick=async()=>{
     const query=q.value.trim(),id=++seq;
     if(query.length<2){out.textContent='두 글자 이상 입력하세요.';return}
     btn.disabled=true;out.textContent='조회 중…';
     try{
       const r=await fetch('https://mangotree-ai.vercel.app/api/grant-company',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query}),credentials:'omit',signal:AbortSignal.timeout(14000)});
       if(!r.ok)throw Error();
       const {rows}=await r.json();if(id!==seq)return;
       out.textContent=rows.length?'사업자등록증과 일치하는 기업을 선택하세요.':'검색된 기업이 없습니다. 가입 후 직접 등록할 수 있습니다.';
       for(const c of rows){
         const b=add(out,'button',[c.name,c.masked,c.status].filter(Boolean).join(' · '));b.type='button';
         b.style.cssText='display:block;width:100%;margin-top:7px;padding:12px;border:1px solid #99958d;border-radius:10px;background:white;color:#161616;text-align:left;white-space:normal';
         b.disabled=/휴업|폐업/.test(c.status||'');
         b.onclick=()=>choose(c);
       }
     }catch{if(id===seq)out.textContent='조회에 실패했습니다. 가입한 뒤 다시 등록할 수 있습니다.'}
     finally{if(id===seq)btn.disabled=false}
   };
   form.addEventListener('submit',e=>{
     sync();
     if(!token.value||(agree.checked&&(!selected||!region.value||!industry.value))){
       e.preventDefault();e.stopImmediatePropagation();
       note.textContent=token.value?'소재지와 업종을 선택하세요.':'인증 정보를 다시 확인하고 있습니다. 잠시 후 재시도하세요.';
       if(!selected)out.textContent=note.textContent;
       options.open=true;box.scrollIntoView();if(!token.value)loadToken();return;
     }
   },true);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
