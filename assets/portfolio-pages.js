(()=>{
// 분야별 최대 100개(서버 상한). 카드는 12개씩 페이지로 나눠 보여 주고 이미지는 지연 로딩한다.
const API='https://mangotree.co.kr/api/portfolio.php?cat=all&limit=100',TIMEOUT=8000;
const list=document.querySelector('ul.x-works');

// DB 값은 textContent·속성으로만 넣는다(innerHTML 금지). URL 은 http(s)만 허용.
function safeUrl(v){try{const u=new URL(String(v),location.href);return /^https?:$/.test(u.protocol)?u.href:'';}catch(e){return '';}}
// 고객사 홈페이지 주소: 관리자 입력값이라 공백·http:// 누락("malin.mangotree.co.kr")이 섞여 온다.
// 앞뒤 공백 제거, 스킴 없는 도메인은 http:// 를 붙이고, 상대경로로는 해석하지 않는다(절대 http(s) 주소만).
function siteUrl(v){const s=String(v||'').trim();if(!s)return '';const w=/^[a-z][a-z0-9+.-]*:/i.test(s)?s:(/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?([/?#]|$)/i.test(s)?'http://'+s:'');
  try{const u=new URL(w);return /^https?:$/.test(u.protocol)&&u.hostname?u.href:'';}catch(e){return '';}}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function buildCard(it){
  // homepage_link(실제 고객사 홈페이지·쇼핑몰 주소)는 카드에 data-site-url 로 두고, 크게 보기 모달 안의 「사이트 방문」 버튼으로 연다.
  const cat=String(it.cat||''),catName=String(it.catName||''),title=String(it.title||''),site=siteUrl(it.homepage_link),link=safeUrl(it.link)||site,thumb=safeUrl(it.thumb),video=!!it.youtubeId;
  if(!cat||!title||!thumb)return null;
  // 탭이 없는 새 영상 분류(2026-12-28: 숙박영상 lodging·제품영상 product·홍보영상 promo)는 「촬영·영상」 탭에 넣는다. 카드의 분류 이름은 API 값 그대로.
  const tabCat=video&&!document.querySelector('.pf-tab[data-f="'+(/^[\w-]+$/.test(cat)?cat:'_')+'"]')?'shoot':cat;
  const li=el('li','x-work pf-card'+(video?' pf-video':''));li.dataset.cat=tabCat;if(site)li.dataset.siteUrl=site;
  const fig=el('figure'),a=el(link?'a':'span','x-wlink');
  // 망고트리 게시물은 작업물 상세 페이지(work.html)로, 영상·외부 주소는 새 창으로
  const detail=window.mtDetailUrl?window.mtDetailUrl(link):'';
  if(link)a.dataset.post=link;
  if(detail)a.href=detail;else if(link){a.href=link;a.target='_blank';a.rel='noopener noreferrer';}
  // 상세페이지는 긴 썸네일(400×800, tools/make_tall_thumbs.py)이 있으면 그것을 쓴다. 없거나 못 불러오면 API 썸네일.
  const iid=(/[?&]it_id=(\d+)/.exec(String(it.link||''))||[])[1],tall=cat==='detail'&&iid&&window.MT_TALL&&window.MT_TALL[iid];
  const img=el('img');img.alt='';img.width=400;img.height=tall?800:541;img.loading='lazy';img.decoding='async';
  if(tall){img.src='assets/portfolio/tall/'+iid+'.webp';img.addEventListener('error',()=>{img.height=541;img.src=thumb;},{once:true});}else img.src=thumb;
  a.append(img);
  if(video){const p=el('span','video-play');p.setAttribute('aria-hidden','true');a.append(p);}
  const name=el('span','x-wname',title);
  const sr=' — '+catName+' 작업물'+(video?(link?', 유튜브에서 재생 (새 창)':''):', 상세 보기');
  name.append(el('span','sr-only',sr));a.append(name);
  const cap=el('figcaption');cap.append(el('span','x-wcat',catName));
  fig.append(a,cap);li.append(fig);return li;
}

async function loadFromApi(){
  if(!list||!window.fetch||!window.AbortController)return false;
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),TIMEOUT);
  list.setAttribute('aria-busy','true');
  try{
    const res=await fetch(API,{signal:ctrl.signal,headers:{Accept:'application/json'}});
    if(!res.ok)throw new Error('HTTP '+res.status);
    const json=await res.json();try{sessionStorage.setItem('mt_pf_api',JSON.stringify(json));}catch(e){}
    const items=json&&json.status==='success'&&json.data&&Array.isArray(json.data.items)?json.data.items:[];
    // 릴스·쇼츠(cat=reels, 2026-12-24 부터 API에 포함)는 세로 쇼츠 카드(data-cat="shorts")로 만들어 목록 끝에 둔다.
    // 이 카드가 있으면 loadShorts(/api/board-shorts, Vercel 전용)는 건너뛴다. 실제 사이트(Apache)에는 그 함수가 없다.
    const reels=items.filter(it=>it.cat==='reels').map(it=>{const id=String(it.youtubeId||'');const c=buildShort(Object.assign({},it,{thumbFallback:/^[\w-]+$/.test(id)?'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg':''}));if(c)c.dataset.src='api';return c;}).filter(Boolean);
    const cards=items.filter(it=>it.cat!=='reels').map(buildCard).filter(Boolean);
    if(!cards.length)throw new Error('빈 응답');
    // HTML의 영상 카드를 남겨, API 카드 4개마다 1개씩 섞어 넣는다(AI 영상 탭이 비지 않게).
    // API에도 AI 영상이 오면(2026-12 부터) 같은 유튜브 영상의 HTML 카드는 빼서 두 번 나오지 않게 한다.
    const apiYt=new Set(items.map(it=>String(it.youtubeId||'')).filter(Boolean));
    const videos=[...list.querySelectorAll('.pf-video')].filter(v=>{const m=/[?&]v=([\w-]+)|youtu\.be\/([\w-]+)|shorts\/([\w-]+)/.exec((v.querySelector('a[href]')||{}).href||'');const id=m&&(m[1]||m[2]||m[3]);return !(id&&apiYt.has(id));}),mixed=[];
    cards.forEach((c,i)=>{mixed.push(c);if(i%4===3&&videos.length)mixed.push(videos.shift());});
    mixed.push(...videos);
    list.replaceChildren(...mixed,...reels);
    return true;
  }catch(e){
    console.warn('[portfolio] API 로드 실패, 정적 카드 사용:',e&&e.name==='AbortError'?'타임아웃':e);
    return false;
  }finally{clearTimeout(timer);list.removeAttribute('aria-busy');}
}

// 쇼츠·릴스: 망고트리 영상 게시판 「릴스ㆍ쇼츠」 분류(bo_table=video&sca=릴스ㆍ쇼츠)를 /api/board-shorts 가 읽어 준다.
// 카드는 data-cat="shorts" 로 목록 끝에 붙이고, 누르면 유튜브 쇼츠가 새 창으로 열린다. 실패하면 탭은 「작업물이 없습니다」 안내.
const SHORTS_API='/api/board-shorts';
function buildShort(it){
  const title=String(it.title||''),link=safeUrl(it.link),thumb=safeUrl(it.thumb),fb=safeUrl(it.thumbFallback);
  if(!title||!link||!thumb)return null;
  const li=el('li','x-work pf-card pf-video pf-short');li.dataset.cat='shorts';
  const fig=el('figure'),a=el('a','x-wlink');a.href=link;a.target='_blank';a.rel='noopener noreferrer';
  const img=el('img');img.alt='';img.width=270;img.height=480;img.loading='lazy';img.decoding='async';img.src=thumb;
  if(fb)img.addEventListener('error',()=>{img.src=fb;},{once:true});
  const p=el('span','video-play');p.setAttribute('aria-hidden','true');
  const name=el('span','x-wname',title);name.append(el('span','sr-only',' — 쇼츠·릴스 작업물, 유튜브에서 재생 (새 창)'));
  a.append(img,p,name);const cap=el('figcaption');cap.append(el('span','x-wcat','쇼츠·릴스'));fig.append(a,cap);li.append(fig);return li;
}
async function loadShorts(){
  if(!list||!window.fetch||!window.AbortController)return false;
  if(list.querySelector('.pf-short[data-src="api"]'))return false; // 포트폴리오 API가 이미 릴스·쇼츠를 줬다
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000);
  try{
    const res=await fetch(SHORTS_API,{signal:ctrl.signal,headers:{Accept:'application/json'}});
    if(!res.ok)throw new Error('HTTP '+res.status);
    const json=await res.json();
    const items=json&&json.status==='success'&&json.data&&Array.isArray(json.data.items)?json.data.items:[];
    const cards=items.map(buildShort).filter(Boolean);
    if(!cards.length)return false;
    list.querySelectorAll('.pf-short').forEach(c=>c.remove());list.append(...cards);return true;
  }catch(e){console.warn('[portfolio] 쇼츠·릴스 로드 실패:',e&&e.name==='AbortError'?'타임아웃':e);return false;}
  finally{clearTimeout(timer);}
}

// 반환값: 카드 목록을 다시 읽어 렌더하는 refresh 함수(API 카드로 교체된 뒤 호출).
function initGallery(){
let cards=[...document.querySelectorAll('.pf-card')];
const tabs=[...document.querySelectorAll('.pf-tab')],nav=document.querySelector('[data-pf-pages]');if(!tabs.length||!nav)return ()=>{};
const count=document.querySelector('[data-pf-count]'),empty=document.querySelector('[data-pf-empty]'),works=document.getElementById('works');let category=tabs.some(t=>t.dataset.f===location.hash.slice(1))?location.hash.slice(1):'all',page=1;const size=12;
function render(focus){const filtered=cards.filter(c=>category==='all'||c.dataset.cat===category),pages=Math.max(1,Math.ceil(filtered.length/size));page=Math.max(1,Math.min(page,pages));cards.forEach(c=>c.hidden=true);filtered.slice((page-1)*size,page*size).forEach(c=>c.hidden=false);tabs.forEach(t=>{const on=t.dataset.f===category;t.classList.toggle('on',on);t.setAttribute('aria-pressed',String(on));});const qa=document.querySelector('[data-pf-quote]');if(qa){const sv={detail:'detail',shoot:'shoot',home:'home',print:'print'}[category];qa.href='quote.html'+(sv?'?service='+sv:'');}count.textContent=filtered.length+'개 작업 · '+page+' / '+pages+' 페이지';empty.hidden=filtered.length>0;nav.replaceChildren();
function add(label,n,disabled,current){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.dataset.page=n;b.setAttribute('aria-label',label+' 페이지');if(current)b.setAttribute('aria-current','page');nav.append(b);}
add('이전',page-1,page===1,false);/* 페이지가 많으면 1·마지막과 현재 앞뒤 2쪽만 보이고 사이는 … 로 줄인다 */const show=new Set([1,pages]);for(let i=page-2;i<=page+2;i++)if(i>=1&&i<=pages)show.add(i);let prev=0;[...show].sort((x,y)=>x-y).forEach(i=>{if(i-prev>1){const g=document.createElement('span');g.className='pf-gap';g.textContent='…';g.setAttribute('aria-hidden','true');nav.append(g);}add(String(i),i,false,i===page);prev=i;});add('다음',page+1,page===pages,false);
if(focus){works.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});const heading=document.getElementById('xGal');heading.tabIndex=-1;heading.focus({preventScroll:true});}}
tabs.forEach(t=>t.addEventListener('click',()=>{category=t.dataset.f;page=1;history.replaceState(null,'',category==='all'?location.pathname:('#'+category));render(false);}));nav.addEventListener('click',e=>{const b=e.target.closest('button[data-page]');if(b){page=Number(b.dataset.page);render(true);}});document.querySelectorAll('[data-f-reset]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();category='all';page=1;render(true);}));render(false);if(category!=='all')works.scrollIntoView();
return ()=>{cards=[...document.querySelectorAll('.pf-card')];page=1;render(false);};
}

// 퍼즐(masonry) 배치: 카드마다 실제 높이에 맞춰 grid-row-end:span N 을 준다(행 단위 2px, CSS .is-masonry).
// ResizeObserver 로 이미지 로드·창 크기·탭 전환(숨김 해제) 때마다 다시 계산. 가로 순서는 그대로라 페이지 순서 유지.
const masonryApi=window.mtMasonry?window.mtMasonry(list,'.x-work'):{relayout(){}};
const masonry=()=>masonryApi.relayout();

// 정적 카드로 먼저 탭·페이지를 띄워 두고(로딩 중 61개 전부 노출 방지),
// API 카드로 교체되면 같은 상태(탭·해시)로 다시 렌더한다. 실패 시 정적 카드 유지.
const refresh=initGallery();
// 쇼츠·릴스는 작업물 API 교체가 끝난 뒤 목록 끝에 붙인다(교체 때 지워지지 않게).
loadFromApi().then(replaced=>loadShorts().then(added=>{if(replaced||added){refresh();masonry();}}));

// 작업물 상세 페이지 연결: 정적 카드(HTML)의 망고트리 게시물 링크도 work.html 로 바꾼다(API 카드는 buildCard 에서 처리).
(()=>{if(!list||!window.mtDetailUrl)return;const fix=()=>list.querySelectorAll('.pf-card:not(.pf-video) a.x-wlink[target]').forEach(a=>{const d=window.mtDetailUrl(a.href);if(!d)return;a.dataset.post=a.href;a.href=d;a.removeAttribute('target');a.removeAttribute('rel');const sr=a.querySelector('.sr-only');if(sr)sr.textContent=sr.textContent.replace(/,? ?망고트리 작업 페이지에서 보기 \(새 창\)/,', 상세 보기');});
fix();new MutationObserver(fix).observe(list,{childList:true});})();
// 제품 촬영(촬영·영상 분야, data-cat="shoot") 카드만 상세 페이지 대신 크게 보기 모달로 연다(assets/work-modal.js).
// 게시물 원본 이미지를 불러오고, 없으면 카드 이미지를 크게 보여 준다. Ctrl·Cmd·Shift 클릭은 원래 링크(상세 페이지) 그대로.
(()=>{if(!list)return;
  const shootCard=t=>{const c=t.closest('.pf-card[data-cat="shoot"]:not(.pf-video)');return c&&list.contains(c)?c:null;};
  const fullSrc=src=>String(src||'').replace('/portfolio/thumbs/','/portfolio/');
  const label=()=>list.querySelectorAll('.pf-card[data-cat="shoot"]:not(.pf-video) .x-wlink').forEach(t=>{t.setAttribute('aria-haspopup','dialog');if(t.tagName!=='A'){t.tabIndex=0;t.setAttribute('role','button');}const sr=t.querySelector('.sr-only');if(sr)sr.textContent=sr.textContent.replace(/, 상세 보기$|, 크게 보기$/,'')+', 크게 보기';});
  label();new MutationObserver(label).observe(list,{childList:true});
  const open=(card,opener)=>{if(!window.mtWorkModal)return false;const i=card.querySelector('img');const a=card.querySelector('.x-wlink');
    window.mtWorkModal.open({link:(a&&a.dataset.post)||'',fallback:fullSrc(i?(i.currentSrc||i.src):''),alt:(card.querySelector('.x-wname')?.firstChild?.textContent||'').trim(),opener:opener||a});return true;};
  list.addEventListener('click',e=>{const c=shootCard(e.target);if(!c||e.ctrlKey||e.metaKey||e.shiftKey)return;const t=c.querySelector('.x-wlink');if(!t||!t.contains(e.target))return;if(open(c,t))e.preventDefault();});
  list.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target;if(t.tagName==='A'||!t.classList||!t.classList.contains('x-wlink'))return;const c=shootCard(t);if(!c)return;e.preventDefault();open(c,t);});
})();
})();
