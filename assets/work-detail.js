/* 작업물 상세 페이지(work.html)
   - 주소: work.html?it_id=<상품 번호> 또는 work.html?bo=<게시판>&wr=<글 번호> (window.mtDetailUrl 이 만든다)
   - 제목·분야·고객사 사이트 주소는 포트폴리오 API(분야별 최대 100개)에서 같은 글을 찾아 쓴다.
     못 찾으면 기본 제목으로 두고 이미지는 그대로 보여 준다.
   - 본문 이미지는 window.mtPostImages(실제 사이트에서는 망고트리 게시물 직접 읽기, 그 밖에서는 /api/post-images)로 불러온다.
     실패하면 썸네일(긴 썸네일 우선)을 보여 준다.
   - 아래에 같은 분야의 다른 작업물 4개를 상세 페이지 링크로 보여 준다.
   - 「이런 작업 문의하기」는 분야(상세페이지·촬영·홈페이지·인쇄)를 견적문의 페이지에 넘겨 미리 선택해 둔다.
   - API 값은 textContent·속성으로만 넣는다(innerHTML 금지). */
(function () {
  var API = 'https://mangotree.co.kr/api/portfolio.php?cat=all&limit=100';
  var q = new URLSearchParams(location.search);
  var itId = /^\d+$/.test(q.get('it_id') || '') ? q.get('it_id') : '';
  var bo = /^[\w-]+$/.test(q.get('bo') || '') ? q.get('bo') : '', wr = /^\d+$/.test(q.get('wr') || '') ? q.get('wr') : '';
  var $ = function (id) { return document.getElementById(id); };
  var title = $('wdTitle'), cat = $('wdCat'), catLink = $('wdCatLink'), site = $('wdSite'), status = $('wdStatus'), box = $('wdImages');
  if (!title || !box) return;

  var link = itId ? 'https://mangotree.co.kr/shop/item.php?it_id=' + itId : (bo && wr ? 'https://mangotree.co.kr/bbs/board.php?bo_table=' + bo + '&wr_id=' + wr : '');
  if(q.has('video')){
    var videoId=q.get('video');
    var quote=$('wdQuote');
    quote.hidden=true;
    status.textContent='영상을 불러오는 중…';
    catLink.href='portfolio.html#video';
    function unavailable(){
      status.textContent='';
      title.textContent='영상을 찾을 수 없습니다';
      catLink.textContent='영상 목록으로';
      box.textContent='목록에서 다른 영상을 선택해 주세요.';
    }
    if(!/^[\w-]{11}$/.test(videoId)){unavailable();return;}
    var videos=[];
    function findVideo(j){
      videos=Array.isArray(j?.data?.items)?j.data.items:[];
      return j?.data?.items?.find(function(item){return item.youtubeId===videoId;});
    }
    var staticClips={"AoTlfqULUxw": ["캠핑 웨건", true], "UxoGXknf4Wg": ["펫샴푸", true], "HjIeEHl8vAU": ["피자 만들기", true], "M5vJxDMDc1k": ["떡볶이와 분식", false], "rOBABGHPd2k": ["함밥스테이크", true], "Iz1VYCEEB_U": ["스테비아 핫초코", true], "osyn1wTWmIU": ["바질토마토 수제청", true], "DC-fjyGSZbg": ["도마위에서 레몬슬라이스하기", false], "nObBrVBZW88": ["한우 안심 영상 생성", false], "lXD_3Lk_Xgw": ["캠핑에서 닭갈비 술안주", false], "dhqQt91mq98": ["사진한장으로 만든 애니메이션 같은 AI 영상", false], "xyuouYOTRUc": ["사진한장으로 만든 AI영상(유기그리들에 고기 굽기)", false], "U0RsWT7Kank": ["사진 한장으로 만드는 AI 영상(깊은물 소금)", false]};
    var clip=staticClips[videoId];
    var fallback=clip?{title:clip[0],vertical:clip[1],cat:clip[1]?'reels':'video',catName:clip[1]?'숏폼 영상':'영상'}:null;
    getList().then(function(j){
      var found=findVideo(j);
      if(found||fallback)return found||fallback;
      return fetch(API,{signal:AbortSignal.timeout(10000)}).then(function(r){return r.json();}).then(findVideo);
    }).catch(function(){return fallback;}).then(function(it){
      if(!it){unavailable();return;}
      var name=String(it.title||'영상 작업물').trim();
      var vertical=it.vertical===true||it.cat==='reels';
      var group=['reels','product','lodging'].includes(it.cat)?it.cat:'video';
      title.textContent=name;
      document.title=name+' | 망고트리 영상';
      cat.textContent=it.catName||'영상';
      catLink.href='portfolio.html#'+group;
      catLink.textContent=(it.catName||'영상')+' 목록';
      var frame=document.createElement('iframe');
      frame.title=name+' 영상 재생';
      frame.src='https://www.youtube-nocookie.com/embed/'+videoId+'?playsinline=1&rel=0';
      frame.allow='encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.style.cssText='display:block;margin:auto;border:0;background:#111;border-radius:16px;width:100%;'+(vertical?'max-width:min(405px,40vh);aspect-ratio:9/16':'max-width:860px;aspect-ratio:16/9');
      box.appendChild(frame);
      var source=document.createElement('a');
      source.textContent='YouTube에서 보기 ↗';source.href='https://www.youtube.com/watch?v='+videoId;
      source.target='_blank';source.rel='noopener noreferrer';
      source.style.cssText='justify-self:center;padding:16px;font-size:14px;text-decoration:underline';
      box.appendChild(source);
      status.textContent='';
      quote.href='quote.html?'+new URLSearchParams({service:'shoot',video:videoId,sample:Array.from(name).slice(0,100).join('')});
      quote.hidden=false;
      var ul=$('wdMore'),seen=new Set([videoId]);
      var others=videos.concat(Object.keys(staticClips).map(function(id){
        return {youtubeId:id,title:staticClips[id][0],cat:staticClips[id][1]?'reels':'video'};
      })).filter(function(x){
        if(!x||!/^[\w-]{11}$/.test(x.youtubeId||'')||seen.has(x.youtubeId))return false;
        seen.add(x.youtubeId);return true;
      }).sort(function(a,b){return Number(b.cat===it.cat)-Number(a.cat===it.cat);});
      if(!ul||!others.length)return;
      $('wdMoreTitle').textContent='다른 영상 보기';
      $('wdMoreLink').href='portfolio.html#video';
      $('wdMoreLink').textContent='영상 전체 보기 →';
      var next=document.createElement('button'),offset=0;
      next.type='button';next.className='btn btn-dark';next.textContent='영상 더 보기';
      next.style.cssText='margin:30px auto 0;display:flex';
      ul.after(next);
      function appendVideos(){
        var batch=others.slice(offset,offset+8);
        batch.forEach(function(x){
          var li=document.createElement('li'),a=document.createElement('a'),img=document.createElement('img'),label=document.createElement('span');
          a.href='work.html?video='+x.youtubeId;
          img.loading='lazy';img.alt='';img.width=480;img.height=270;
          img.style.cssText='aspect-ratio:16/9;object-fit:cover;background:#eee';
          img.src='https://i.ytimg.com/vi/'+x.youtubeId+'/hqdefault.jpg';
          label.textContent=x.title||'영상 보기';
          label.style.overflowWrap='anywhere';
          a.append(img,label);li.appendChild(a);ul.appendChild(li);
        });
        if(offset)ul.children[offset].firstElementChild.focus({preventScroll:true});
        offset+=batch.length;
        if(offset>=others.length)next.remove();
      }
      next.onclick=appendVideos;appendVideos();
      ul.closest('section').hidden=false;
    }).catch(unavailable);
    return;
  }
  if (!link) {
    title.textContent = '작업물을 찾을 수 없습니다';
    status.textContent = '';
    box.appendChild(Object.assign(document.createElement('p'), { className: 'wd-empty', textContent: '주소가 올바르지 않습니다. 포트폴리오 목록에서 다시 골라 주세요.' }));
    return;
  }

  var sampleQuery=itId?'it_id='+itId:'bo='+bo+'&wr='+wr;
  if($('wdQuote'))$('wdQuote').href='quote.html?'+sampleQuery;
  function safe(v) { try { var u = new URL(String(v), location.href); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (e) { return ''; } }
  function siteUrl(v) { var s = String(v || '').trim(); if (!s) return ''; if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = /^[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(s) ? 'http://' + s : ''; return /^https?:\/\//i.test(s)?safe(s):''; }
  function clean(t) { return String(t || '').replace(/^\s*\[[A-Za-z]*\d+\]\s*/, '').replace(/\s*(상세페이지|홈페이지)\s*제작\s*$/, '').trim(); }
  function key(l) { try { var u = new URL(l); return u.searchParams.get('it_id') || (u.searchParams.get('bo_table') + ':' + u.searchParams.get('wr_id')); } catch (e) { return ''; } }
  function tallOf(l) { var id = (/[?&]it_id=(\d+)/.exec(l || '') || [])[1]; return id && window.MT_TALL && window.MT_TALL[id] ? 'assets/portfolio/tall/' + id + '.webp' : ''; }
  var me = itId || (bo + ':' + wr), thumb = '';

  function addImg(src, alt, alt2) {
    var i = document.createElement('img'); i.alt = alt || ''; i.decoding = 'async'; i.src = src;
    if (alt2 && alt2 !== src) i.addEventListener('error', function () { i.src = alt2; }, { once: true });
    box.appendChild(i); return i;
  }
  function showFallback() { box.textContent = ''; var s = tallOf(link) || thumb; if (s) addImg(s, title.textContent); status.textContent = ''; }

  // 1) 본문 이미지
  (window.mtPostImages ? window.mtPostImages(link) : Promise.reject(new Error('no loader'))).then(function (res) {
    box.textContent = '';
    var first = null;
    res.images.forEach(function (src, k) { if (!src) return; var i = addImg(src, k ? '' : title.textContent, res.fallbacks[k]); if (!first) first = i; });
    if (first && !(first.complete && first.naturalWidth)) {
      first.addEventListener('load', function () { status.textContent = ''; }, { once: true });
      first.addEventListener('error', function () { setTimeout(function () { status.textContent = ''; }, 1500); }, { once: true });
    } else status.textContent = '';
  }, function () { if (thumb || tallOf(link)) showFallback(); else waitMeta = true; });
  var waitMeta = false;

  // 2) 제목·분야·사이트, 다른 작업물
  // 포트폴리오·검색에서 이미 받은 목록(sessionStorage 'mt_pf_api')이 있으면 그것을 쓰고, 없으면 받는다(느리면 한 번 더 시도).
  function getList() {
    try { var c = sessionStorage.getItem('mt_pf_api'); if (c) return Promise.resolve(JSON.parse(c)); } catch (e) {}
    function once(ms) {
      var ctrl = new AbortController(), t = setTimeout(function () { ctrl.abort(); }, ms);
      return fetch(API, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
        .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }, function (e) { clearTimeout(t); throw e; });
    }
    return once(15000).catch(function () { return once(15000); }).then(function (j) { try { sessionStorage.setItem('mt_pf_api', JSON.stringify(j)); } catch (e) {} return j; });
  }
  getList()
    .then(function (j) {
      var items = j && j.status === 'success' && j.data && Array.isArray(j.data.items) ? j.data.items : [];
      var it = items.filter(function (x) { return key(x.link) === me; })[0];
      if (!it) return;
      var name = clean(it.title) || '작업물', catName = String(it.catName || ''), c = String(it.cat || '');
      title.textContent = name;
      cat.textContent = catName || 'WORK';
      document.title = name + (catName ? ' · ' + catName : '') + ' | MANGOTREE AI+';
      var sv = { detail: 'detail', shoot: 'shoot', home: 'home', print: 'print' }[c];
      if ($('wdQuote')) $('wdQuote').href = 'quote.html?' + (sv?'service='+sv+'&':'')+sampleQuery+'&sample='+encodeURIComponent(Array.from(name).slice(0,100).join(''));
      if (c) { catLink.textContent = catName; catLink.href = 'portfolio.html#' + c; $('wdMoreLink').href = 'portfolio.html#' + c; }
      thumb = safe(it.thumb);
      if (waitMeta) showFallback();
      var s = siteUrl(it.homepage_link);
      if (s && /^https?:\/\/[^/]+/i.test(s) && !new URL(s).username && !new URL(s).password) {
        var holder=document.createElement('div');
        holder.style.cssText='display:flex;gap:8px 14px;flex-wrap:wrap;align-items:baseline;margin-top:18px;font-size:16px';
        var label=document.createElement('strong');label.textContent=/쇼핑몰|스토어|smartstore/i.test(name+' '+s)?'쇼핑몰':'웹사이트';
        site.className='wd-url';site.href=s;site.target='_blank';site.rel='noopener noreferrer';site.hidden=false;
        site.textContent=s+' ↗';site.style.cssText='text-decoration:underline;text-underline-offset:4px;overflow-wrap:anywhere;color:#333;min-width:0';
        site.setAttribute('aria-label',name+' '+s+' 새 창에서 열기');holder.append(label,site);title.after(holder);
      }
      // 같은 분야 다른 작업물 4개
      var more = items.filter(function (x) { return x.cat === c && key(x.link) !== me && window.mtDetailUrl && window.mtDetailUrl(x.link); }).slice(0, 4);
      var ul = $('wdMore');
      more.forEach(function (x) {
        var li = document.createElement('li'), a = document.createElement('a'), img = document.createElement('img'), n = document.createElement('span');
        a.href = window.mtDetailUrl(x.link);
        var tall = tallOf(x.link); img.src = tall || safe(x.thumb); img.alt = ''; img.width = 400; img.height = tall ? 800 : 541; img.loading = 'lazy'; img.decoding = 'async';
        if (tall) img.addEventListener('error', function () { img.height = 541; img.src = safe(x.thumb); }, { once: true });
        n.textContent = clean(x.title);
        a.appendChild(img); a.appendChild(n); li.appendChild(a); ul.appendChild(li);
      });
      if (more.length) ul.closest('section').hidden = false;
    })
    .catch(function () { if (waitMeta) { status.textContent = ''; box.appendChild(Object.assign(document.createElement('p'), { className: 'wd-empty', textContent: '이미지를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.' })); } })
})();
