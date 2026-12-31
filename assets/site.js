/* 모든 페이지 공통 동작: 헤더 그림자, 모바일 메뉴, 등장 효과, 맨 위로, 포트폴리오 필터 */
(function(){
  var doc=document.documentElement;
  var reduce=window.matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* 헤더 그림자 · 맨 위로 버튼 */
  var header=document.getElementById('header');
  var toTop=document.getElementById('toTop');
  function onScroll(){
    var y=window.scrollY;
    if(header)header.classList.toggle('scrolled',y>16);
    if(toTop)toTop.classList.toggle('show',y>420);
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  onScroll();
  if(toTop)toTop.addEventListener('click',function(){
    window.scrollTo({top:0,behavior:reduce?'auto':'smooth'});
  });

  /* 모바일 메뉴: aria-expanded, Escape 닫기, 포커스 반환 */
  var burger=document.getElementById('burger');
  var nav=document.getElementById('navLinks');
  if(burger&&nav){
    function setOpen(open,returnFocus){
      nav.classList.toggle('open',open);
      burger.setAttribute('aria-expanded',open?'true':'false');
      burger.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');
      if(open){var first=nav.querySelector('a');if(first)first.focus();}
      else if(returnFocus)burger.focus();
    }
    burger.addEventListener('click',function(){setOpen(!nav.classList.contains('open'),false);});
    nav.addEventListener('click',function(e){if(e.target.closest('a'))setOpen(false,false);});
    document.addEventListener('keydown',function(e){
      if(e.key==='Escape'&&nav.classList.contains('open'))setOpen(false,true);
    });
    document.addEventListener('click',function(e){
      if(nav.classList.contains('open')&&!nav.contains(e.target)&&!burger.contains(e.target))setOpen(false,false);
    });
    window.addEventListener('resize',function(){
      if(window.innerWidth>960&&nav.classList.contains('open'))setOpen(false,false);
    });
  }


  /* 모바일 하단 견적문의 링크: 견적문의 페이지 자신, 하단 고정 바가 있는 진단·녹음기 화면에는 넣지 않음 */
  if(!document.body.classList.contains('quote-page')&&!document.querySelector('.dx-sticky, .rec-main')){
    var qf=document.createElement('a');qf.className='quote-fab';qf.href='quote.html';qf.textContent='견적문의';
    var fabRef=document.querySelector('.contact-fab');
    if(fabRef)fabRef.parentNode.insertBefore(qf,fabRef);else document.body.appendChild(qf);
  }

  /* 첫 화면(히어로)에 주요 행동 버튼이 보이는 동안 떠 있는 문의 버튼을 감춤 */
  var hero=document.querySelector('.hero, .h-hero, .dx-hero');
  if(hero&&document.querySelector('.contact-fab, .quote-fab')&&'IntersectionObserver' in window){
    new IntersectionObserver(function(es){
      document.body.classList.toggle('fab-off',es[0].isIntersecting);
    },{rootMargin:'0px 0px -35% 0px'}).observe(hero);
  }

  /* 등장 효과: 지원·허용될 때만 숨김을 켜고, 이미 화면에 있는 요소는 바로 표시 */
  var items=[].slice.call(document.querySelectorAll('.reveal'));
  if(items.length&&!reduce&&'IntersectionObserver' in window){
    var vh=window.innerHeight;
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});
    },{threshold:.1,rootMargin:'0px 0px -40px 0px'});
    items.forEach(function(el,i){
      if(el.getBoundingClientRect().top<vh){el.classList.add('in');return;}
      el.style.transitionDelay=(i%4*55)+'ms';
      io.observe(el);
    });
    doc.classList.add('reveal-on');
  }

  /* 주소 #앵커로 들어온 경우: 웹폰트·이미지가 늦게 로드되며 레이아웃이 밀리면 대상 위치를 한 번 더 맞춤.
     사용자가 먼저 스크롤했다면 건드리지 않음 */
  var hashTarget=null;
  try{hashTarget=location.hash.length>1?document.getElementById(decodeURIComponent(location.hash.slice(1))):null;}catch(e){}
  if(hashTarget){
    var userMoved=false;
    ['wheel','touchstart','keydown','mousedown'].forEach(function(ev){window.addEventListener(ev,function(){userMoved=true;},{once:true,passive:true});});
    var realign=function(){if(!userMoved)hashTarget.scrollIntoView({behavior:'auto',block:'start'});};
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(realign);
    window.addEventListener('load',realign);
  }

  /* 포트폴리오 분류 필터: aria-pressed, 결과 개수, 빈 결과, 주소 #detail·#shoot·#home·#print 연동 */

})();

(()=>{const button=document.querySelector('[data-usecase-more]');if(!button)return;const items=[...document.querySelectorAll('[data-usecase-extra]')],count=document.querySelector('[data-usecase-more-count]');let shown=0;button.addEventListener('click',()=>{const next=items.slice(shown,shown+4);next.forEach(el=>el.hidden=false);shown+=next.length;count.textContent='('+(4+shown)+' / '+(4+items.length)+')';button.hidden=shown>=items.length;const gal=document.querySelector('[data-usecase-gallery]');if(gal&&button.hidden)gal.hidden=false;const first=next[0];if(first){first.tabIndex=-1;first.focus({preventScroll:true});first.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}});})();

(function(){
  var bar=document.querySelector('#header .nav-act');
  if(!bar||bar.querySelector('.mt-account'))return;
  var links=document.createElement('div'),style=document.createElement('style');
  links.className='mt-account';
  document.querySelectorAll('.sub-quick .wrap').forEach(function(row){
    var last=row.querySelector('a[href="quote.html"]'),sep=row.querySelector('.sub-quick-sep');
    if(!last||!sep)return;
    [['usecase.html','활용사례'],['pricing.html','요금제']].forEach(function(item){
      if(row.querySelector('a[href="'+item[0]+'"]'))return;
      var a=document.createElement('a');
      a.href=item[0];a.textContent=item[1];
      if(a.pathname===location.pathname)a.setAttribute('aria-current','page');
      last.before(a,sep.cloneNode(true));
    });
  });
  var strip=document.createElement('div');
  strip.className='mt-account-strip';
  links.classList.add('wrap-lg');
  style.textContent=`
  @media(max-width:560px){
    .sub-quick .wrap{gap:0;padding:6px 8px;font-size:14px}
    .sub-quick .wrap a{flex:1;justify-content:center;white-space:nowrap;padding:0}
    .sub-quick .sub-quick-sep{font-size:11px}
  }
  #header .mt-account-strip{background:#fff;box-shadow:inset 0 -1px #f2f2f2}
  #header .mt-account{display:flex;justify-content:flex-end;align-items:center;height:30px}
  #header .mt-account a{display:inline-flex;align-items:center;height:30px;font-size:12px;font-weight:600;color:#494949;white-space:nowrap}
  #header .mt-account a+a:before{content:"";height:10px;width:1px;background:#ccc;margin:0 10px}
  #header .mt-account .mt-company{gap:5px;min-width:0}
  #header .mt-company span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:min(58vw,260px)}
  #header .mt-account a:hover{text-decoration:underline}
  html:has(#header .mt-account-strip){scroll-padding-top:100px}
  #header{background:#fff}
  #header .nav{height:66px}
  #header .nav-links.open{top:96px;max-height:calc(100dvh - 96px)}
  .mt-header-space{height:20px;flex:none}
  @media(max-width:960px){
    #header .nav{height:58px}
    #header .nav-links.open{top:88px;max-height:calc(100dvh - 88px)}
    .mt-header-space{height:12px}
  }
  #header .nav-ai,#header .nav-cta{min-height:36px;padding-block:0}
  @media(min-width:961px){
    #header .nav-act :is(.nav-ai,.nav-cta){box-sizing:border-box;width:clamp(112px,10vw,138px);height:44px;min-height:44px;justify-content:center;padding:0;white-space:nowrap;line-height:1.2}
  }
  @media(min-width:961px) and (max-width:1190px){
    #header .nav,#header .nav-links{gap:12px}
    #header .nav-links a{font-size:14px}
    #header .nav-act>a{padding-inline:10px;font-size:14px}
  }
  @media(max-width:480px){
    #header .nav,#header .mt-account{padding-inline:16px;gap:0}
    #header .nav-act{gap:5px}
    #header .nav-ai{padding-inline:7px}
    #header .logo img{height:auto;width:min(31vw,128px)}
  }
  `;
  document.head.appendChild(style);
  strip.appendChild(links);
  var header=document.getElementById('header');
  header.prepend(strip);
  var space=document.createElement('div');
  space.className='mt-header-space';
  header.after(space);
  function render(member,name){
    links.innerHTML=member?'<a class="mt-company" href="grants.html?profile=1#matcher"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="9"/><circle cx="10" cy="7" r="3"/><path d="M4 16a6 6 0 0 1 12 0"/></svg><span></span></a><a href="/bbs/logout.php?url=%2Fai%2F">로그아웃</a>':'<a href="member.html?mode=login">로그인</a><a href="member.html?mode=join">회원가입</a>';
    if(member){
      var label=name||'내 기업 등록';
      links.querySelector('span').textContent=label;
      links.firstElementChild.title=label+' · 내 기업정보와 맞춤 지원사업';
    }
  }
  var revision=0;
  function refresh(){
    var current=++revision;
    fetch('/ai/grant-profile.php',{cache:'no-store',credentials:'same-origin'})
      .then(function(r){if(!r.ok)throw Error();return r.json();})
      .then(function(d){if(current===revision)render(!!d.signedIn,d.profile&&d.profile.name);})
      .catch(function(){if(current===revision)render(false);});
  }
  render(false);
  refresh();
  window.addEventListener('mtree-profile-updated',refresh);
  window.addEventListener('pageshow',function(e){if(e.persisted)refresh();});
  document.addEventListener('visibilitychange',function(){if(!document.hidden)refresh();});
})();
