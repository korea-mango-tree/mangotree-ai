/* 견적문의 페이지(quote.html) 3단계 신청서
   1) 서비스 복수 선택(필수)  2) 고른 분야만 맞춤 질문 + 공통 항목(모두 선택 입력)  3) 요약 확인·연락처·동의 후 접수
   - 전송은 assets/contact-form.js 의 window.mtContactSend(간편 상담 팝업과 같은 주소·같은 형식·같은 스팸 방지 칸)를 쓴다.
     업체명·연락처·이메일 외의 답변은 모두 「메모」 한 칸에 합친다. 메모가 1000자를 넘으면 자르지 않고 접수를 막아 줄이도록 안내한다.
   - 단계는 주소 #quote-2 같은 해시로 기록해 브라우저 뒤로가기로 이전 단계로 돌아가도 입력값이 유지된다.
     입력값은 이 탭의 sessionStorage에도 임시 저장했다가 접수에 성공하면 지운다.
   - 선택을 해제한 분야의 답변은 화면에 남겨 두되 메모에는 넣지 않는다.
   - 주소 ?service=detail 처럼 분야를 넘기면(포트폴리오 「이런 작업 문의하기」) 그 분야를 미리 골라 둔다(바꿀 수 있음).
   - 성공 응답일 때만 완료 화면을 보여 주고, 실패하면 입력을 그대로 두고 다시 시도·게시판 경로를 안내한다. */
(function () {
  var app = document.querySelector('[data-quote-app]');
  if (!app) return;
  var form = app.querySelector('.q-form');
  var MAX = 1000;
  var STORE = 'mt_quote_draft';

  var BUDGET = ['상담 후 결정', '100만원 미만', '100만~300만원', '300만~500만원', '500만~1,000만원', '1,000만원 이상'];
  var SERVICES = [
    { id: 'shoot', name: '촬영/영상', desc: '제품·공간·행사 사진, 홍보 영상, 출장촬영', q: [
      { k: '출장촬영 지역', t: 'text', ph: '예: 강원 춘천시, 서울 강남구' },
      { k: '촬영 종류', t: 'chips', o: ['제품 단독(누끼)', '연출 컷', '모델 컷', '공간·시설', '행사', '홍보 영상', '숏폼', '기타 영상'] },
      { k: '촬영 대상', t: 'text', ph: '예: 객실 3개, 행사 현장, 제품 5종' },
      { k: '희망 분량', t: 'text', ph: '예: 사진 10컷, 영상 1분' },
      { k: '연출 방향', t: 'text', ph: '예: 밝은 자연광, 소품 활용' } ] },
    { id: 'detail', name: '상세페이지', desc: '상품 상세페이지 기획·디자인', q: [
      { k: '상품 수', t: 'text', ph: '예: 3개' },
      { k: '기획·카피', t: 'radio', o: ['맡기고 싶어요', '준비돼 있어요', '상담 후 결정'] },
      { k: '촬영', t: 'radio', o: ['함께 필요해요', '사진이 있어요', '상담 후 결정'] },
      { k: '보유 자료', t: 'chips', o: ['제품 사진', '기존 상세페이지', '로고·브랜드 자료', '아직 없음'] } ] },
    { id: 'home', name: '홈페이지·쇼핑몰', desc: '기업 홈페이지, 자사 쇼핑몰', q: [
      { k: '제작 구분', t: 'radio', o: ['신규 제작', '기존 사이트 개편'] },
      { k: '필요한 페이지', t: 'text', ph: '예: 회사소개, 제품, 문의 등 5~6쪽' },
      { k: '필요한 기능', t: 'chips', o: ['상품 판매·결제', '회원가입', '예약', '게시판·문의', '다국어'] } ] },
    { id: 'booking', name: '펜션·캠핑장 예약시스템', desc: '객실·사이트 예약, 결제, 요금·재고 관리', q: [
      { k: '숙소 유형', t: 'chips', o: ['펜션', '풀빌라', '캠핑장', '글램핑', '카라반', '기타 숙소'] },
      { k: '객실·사이트 수', t: 'text', ph: '예: 객실 8개, 캠핑 사이트 20개' },
      { k: '도입 방식', t: 'radio', o: ['예약시스템 신규 구축', '기존 홈페이지에 연동', '홈페이지와 함께 제작', '상담 후 결정'] },
      { k: '필요한 예약 기능', t: 'chips', o: ['실시간 예약 달력', '객실·사이트 배치도', '온라인 결제·환불', '성수기·주말 요금', '예약 알림', '외부 예약 채널 연동', '관리자 예약·정산'] },
      { k: '현재 이용 중인 예약 채널', t: 'text', ph: '예: 네이버 예약, 자사 홈페이지' } ] },
    { id: 'print', name: '디자인·인쇄', desc: '패키지, 리플렛, 명함 등', q: [
      { k: '품목·규격', t: 'text', ph: '예: 리플렛 A4 3단, 단상자' },
      { k: '수량', t: 'text', ph: '예: 1,000부' },
      { k: '인쇄', t: 'radio', o: ['인쇄까지 필요', '디자인만', '상담 후 결정'] } ] },
    { id: 'ads', name: '광고·마케팅', desc: '온라인 광고, SNS 운영', q: [
      { k: '채널', t: 'chips', o: ['네이버', '인스타그램', '유튜브', '카카오', '기타'] },
      { k: '목표', t: 'text', ph: '예: 신제품 인지도, 스토어 유입' },
      { k: '광고비', t: 'text', ph: '예: 월 100만원, 미정' } ] },
    { id: 'sales', name: '온라인 판매 지원', desc: '오픈마켓 입점·운영', q: [
      { k: '입점 채널', t: 'chips', o: ['스마트스토어', '쿠팡', '11번가', '자사몰', '기타'] },
      { k: '상품 수', t: 'text', ph: '예: 20개' },
      { k: '운영 범위', t: 'text', ph: '예: 입점과 상품 등록까지' } ] },
    { id: 'ai', name: 'AI·업무 자동화', desc: '반복 업무 자동화, AI 도입', q: [
      { k: '자동화할 업무', t: 'text', ph: '예: 주문 정리, 고객 문의 응대' },
      { k: '지금 쓰는 도구', t: 'text', ph: '예: 엑셀, 스마트스토어 관리자' },
      { k: '목표', t: 'text', ph: '예: 하루 2시간 줄이기' } ] },
    { id: 'etc', name: '기타·상담 필요', desc: '무엇이 필요한지 함께 정리', q: [
      { k: '현재 상황', t: 'area', ph: '지금 어떤 상황인지, 무엇이 고민인지 편하게 적어 주세요.' } ] }
  ];
  var COMMON = [
    { k: '희망일', t: 'text', ph: '예: 3월 말까지, 협의 가능' },
    { k: '예산', t: 'radio', o: BUDGET },
    { k: '참고 URL', t: 'text', ph: 'https://', mode: 'url' },
    { k: '추가 요청', t: 'area', ph: '그 밖에 알려 주실 내용을 적어 주세요.' }
  ];

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  var uid = 0;
  // 질문 하나를 만든다. 입력 이름은 「분야id|질문」 형태.
  function field(prefix, f) {
    var name = prefix + '|' + f.k, wrap;
    if (f.t === 'chips' || f.t === 'radio') {
      wrap = el('fieldset', 'q-field q-choice');
      wrap.appendChild(el('legend', '', f.k));
      var box = el('div', 'q-opts');
      f.o.forEach(function (o) {
        var lab = el('label', 'q-opt'), inp = el('input');
        inp.type = f.t === 'chips' ? 'checkbox' : 'radio'; inp.name = name; inp.value = o;
        lab.appendChild(inp); lab.appendChild(el('span', '', o)); box.appendChild(lab);
      });
      wrap.appendChild(box);
      return wrap;
    }
    wrap = el('label', 'cf-field q-field');
    wrap.appendChild(el('span', '', f.k));
    var input = el(f.t === 'area' ? 'textarea' : 'input');
    if (f.t === 'area') input.rows = 3; else { input.type = 'text'; if (f.mode) input.inputMode = f.mode; }
    input.name = name; input.maxLength = 1000; if (f.ph) input.placeholder = f.ph;
    input.id = 'qf' + (++uid);
    wrap.appendChild(input);
    return wrap;
  }

  // 1단계: 서비스 카드
  var svcBox = app.querySelector('[data-q-services]');
  SERVICES.forEach(function (s) {
    var lab = el('label', 'q-svc'), inp = el('input');
    inp.type = 'checkbox'; inp.name = 'service'; inp.value = s.id;
    var txt = el('span', 'q-svc-txt'); txt.appendChild(el('b', '', s.name)); txt.appendChild(el('small', '', s.desc));
    lab.appendChild(inp); lab.appendChild(txt); svcBox.appendChild(lab);
  });
  var shoot = svcBox.querySelector('[value="shoot"]');
  var tripBox = el('div', '');
  tripBox.style.marginTop = '12px';
  var tripLabel = el('label', 'q-svc'), trip = el('input');
  trip.type='checkbox';trip.name='externalShoot';trip.value='yes';
  var desc=el('span','q-svc-txt');
  desc.appendChild(el('b','','외부 출장촬영이 필요해요'));
  desc.appendChild(el('small','','다음 단계에서 촬영 지역을 입력해 주세요.'));
  tripLabel.append(trip,desc);tripBox.appendChild(tripLabel);svcBox.after(tripBox);
  // 2단계: 분야별 질문 묶음(선택한 것만 보임)
  var detBox = app.querySelector('[data-q-details]');
  var blocks = {};
  SERVICES.forEach(function (s) {
    var b = el('div', 'q-block'); b.hidden = true; b.dataset.svc = s.id;
    b.appendChild(el('h3', 'q-block-h', s.name));
    var fs = el('div', 'q-fields'); s.q.forEach(function (f) { fs.appendChild(field(s.id, f)); });
    b.appendChild(fs); detBox.appendChild(b); blocks[s.id] = b;
  });
  var comBox = app.querySelector('[data-q-common]');
  COMMON.forEach(function (f) { comBox.appendChild(field('common', f)); });

  var area=form.elements['shoot|출장촬영 지역'];
  function needsTrip(){return shoot.checked && trip.checked;}
  function syncTrip(){
    tripBox.hidden=!shoot.checked;
    area.disabled=!needsTrip();
    area.parentElement.style.display=needsTrip()?'':'none';
    area.parentElement.querySelector('span').textContent='출장촬영 지역 (필수) · 시·도와 시·군·구';
    area.setAttribute('aria-required',String(needsTrip()));
  }
  function chosen() { return SERVICES.filter(function (s) { return form.querySelector('input[name="service"][value="' + s.id + '"]').checked; }); }
  function valueOf(name, f) {
    if (f.t === 'chips') return [].map.call(form.querySelectorAll('input[name="' + CSS.escape(name) + '"]:checked'), function (i) { return i.value; }).join(', ');
    if (f.t === 'radio') { var r = form.querySelector('input[name="' + CSS.escape(name) + '"]:checked'); return r ? r.value : ''; }
    var x = form.elements[name]; return x && !x.disabled ? x.value.trim() : '';
  }
  // 답이 있는 항목만 모은다. [{title, rows:[[질문, 답]]}]
  var params=new URLSearchParams(location.search);
  var item=params.get('it_id'),board=params.get('bo'),post=params.get('wr');
  var query=/^\d{1,20}$/.test(item||'')?'it_id='+item:/^[\w-]{1,60}$/.test(board||'')&&/^\d{1,20}$/.test(post||'')?'bo='+board+'&wr='+post:'';
  var video=params.get('video');
  if(/^[\w-]{11}$/.test(video||''))query='video='+video;
  var sample=query?{title:(params.get('sample')||'').replace(/[<>\r\n]/g,' ').trim().slice(0,100)||'선택한 작업물',url:new URL('work.html?'+query,location.href).href}:null;
  if(sample){
    var card=el('div');card.style.cssText='display:flex;align-items:center;gap:12px;padding:14px;margin:12px 0 20px;border-radius:14px;background:#f5f0e6;flex-wrap:wrap';
    var ref=el('a','',sample.title+' ↗');ref.href=sample.url;ref.target='_blank';ref.rel='noopener noreferrer';
    ref.style.cssText='font-weight:700;flex:1;min-width:110px;overflow-wrap:anywhere;text-decoration:underline';
    var remove=el('button','','삭제');remove.type='button';remove.setAttribute('aria-label','참고 작업물 삭제');
    remove.style.cssText='border:none;background:white;padding:9px 12px;border-radius:8px;cursor:pointer';
    remove.onclick=function(){
      sample=null;card.remove();updateCount();
      ['sample','it_id','bo','wr','video'].forEach(function(k){params.delete(k)});
      history.replaceState(history.state,'',location.pathname+'?'+params+location.hash);
    };
    card.append(el('span','','참고 작업물'),ref,remove);svcBox.before(card);
    try{
      var list=JSON.parse(sessionStorage.getItem('mt_pf_api')||'{}').data?.items||[];
      var match=query.startsWith('video=')?(list.find(function(v){return v.youtubeId===video})||{thumb:'https://i.ytimg.com/vi/'+video+'/hqdefault.jpg'}):list.find(function(v){var u=new URL(v.link,location.href).searchParams;return query.startsWith('it_id=')?u.get('it_id')===item:u.get('bo_table')===board&&u.get('wr_id')===post});
      if(match&&match.thumb&&/^https?:$/.test(new URL(match.thumb,location.href).protocol)){
        var thumb=el('img');thumb.alt='';thumb.style.cssText='width:60px;height:60px;object-fit:cover;object-position:top;border-radius:8px';thumb.onerror=function(){thumb.remove()};thumb.src=match.thumb;card.prepend(thumb);
      }
    }catch(ignore){}
  }
  function answers() {
    var out = sample?[{title:'참고 작업물',rows:[['샘플명',sample.title],['상세 링크',sample.url]]}]:[];
    chosen().forEach(function (s) {
      var rows = [];
      s.q.forEach(function (f) { var v = valueOf(s.id + '|' + f.k, f); if (v) rows.push([f.k, v]); });
      out.push({ title: s.name, rows: rows });
    });
    var com = [];
    COMMON.forEach(function (f) { var v = valueOf('common|' + f.k, f); if (v) com.push([f.k, v]); });
    if (com.length) out.push({ title: '공통', rows: com });
    return out;
  }
  function memo() {
    var lines = ['[견적문의] 선택 서비스: ' + chosen().map(function (s) { return s.name; }).join(', ')];
    answers().forEach(function (g) {
      if (!g.rows.length) return;
      lines.push('', '■ ' + g.title);
      g.rows.forEach(function (r) { lines.push('- ' + r[0] + ': ' + r[1]); });
    });
    return lines.join('\n');
  }

  // 글자 수 안내(자르지 않음)
  var countEl = app.querySelector('[data-q-count]');
  function updateCount() {
    var n = memo().length;
    countEl.textContent = '문의 내용 ' + n.toLocaleString() + ' / ' + MAX.toLocaleString() + '자' + (n > MAX ? ' — ' + (n - MAX).toLocaleString() + '자를 줄여 주세요.' : '');
    countEl.classList.toggle('is-over', n > MAX);
    return n;
  }

  // 단계 전환
  var steps = [].slice.call(app.querySelectorAll('[data-q-step]'));
  var dots = [].slice.call(app.querySelectorAll('[data-q-dot]'));
  var current = 1, done = false, pushed = 0;
  function msg(step, text) { var m = app.querySelector('[data-q-msg="' + step + '"]'); m.textContent = text || ''; }
  function syncBlocks() {
    var ids = chosen().map(function (s) { return s.id; });
    Object.keys(blocks).forEach(function (id) { blocks[id].hidden = ids.indexOf(id) < 0; });
  }
  function canGo(n) {
    if (n >= 2 && !chosen().length) return 1;
    if (n >= 3 && needsTrip() && !area.value.trim()) return 2;
    if (n >= 3 && updateCount() > MAX) return 2;
    return 0;
  }
  function render(n, focus) {
    current = n;
    steps.forEach(function (s) { s.hidden = Number(s.dataset.qStep) !== n; });
    dots.forEach(function (d) {
      var k = Number(d.dataset.qDot);
      d.classList.toggle('is-on', k === n); d.classList.toggle('is-done', k < n);
      if (k === n) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
    if (n === 2) { syncBlocks(); updateCount(); }
    if (n === 3) summary();
    if (focus) {
      var t = app.querySelector('[data-q-step="' + n + '"] .q-legend');
      t.tabIndex = -1; t.focus({ preventScroll: true });
      var top = app.getBoundingClientRect().top + window.pageYOffset - 96;
      if (Math.abs(window.pageYOffset - top) > 40) window.scrollTo({ top: top, behavior: 'auto' });
    }
  }
  function stepFromHash() { var m = /^#quote-([123])$/.exec(location.hash); return m ? Number(m[1]) : 1; }
  function go(n) {
    var block = canGo(n);
    if (block) {
      if (block === 1) { msg(1, '맡기고 싶은 일을 하나 이상 골라 주세요.'); if (current !== 1) render(1, true); svcBox.querySelector('input').focus(); }
      else if(needsTrip()&&!area.value.trim()){if(current!==2)render(2,true);msg(2,'출장촬영 지역을 입력해 주세요.');area.focus();}
      else { msg(2, '문의 내용이 ' + MAX.toLocaleString() + '자를 넘습니다. 답변을 조금 줄여 주세요.'); if (current !== 2) render(2, true); }
      return;
    }
    msg(n - 1 > 0 ? n - 1 : 1, '');
    if (stepFromHash() !== n || !/^#quote-/.test(location.hash)) { history.pushState({ q: n }, '', '#quote-' + n); pushed++; }
    render(n, true);
  }
  app.addEventListener('click', function (e) {
    var nx = e.target.closest('[data-q-next]'), pv = e.target.closest('[data-q-prev]'), ed = e.target.closest('[data-q-edit]');
    if (nx) go(Number(nx.dataset.qNext));
    else if (pv) { if (pushed > 0) history.back(); else go(Number(pv.dataset.qPrev)); }
    else if (ed) go(Number(ed.dataset.qEdit));
  });
  // 브라우저 뒤로·앞으로: 입력값은 DOM에 그대로 있으므로 단계만 바꾼다.
  // 단계와 상관없는 해시(#main 등)는 무시한다.
  window.addEventListener('popstate', function () {
    if (done || !/^(#quote(-[123])?)?$/.test(location.hash)) return;
    if (pushed > 0) pushed--;
    var n = stepFromHash();
    if (canGo(n)) { n = canGo(n); history.replaceState({ q: n }, '', '#quote-' + n); }
    render(n, true);
  });

  // 3단계 요약
  var sumBox = app.querySelector('[data-q-summary]');
  function summary() {
    sumBox.textContent = '';
    var head = el('div', 'q-sum-row');
    var dl = el('dl', 'q-sum-svc'); dl.appendChild(el('dt', '', '선택 서비스')); dl.appendChild(el('dd', '', chosen().map(function (s) { return s.name; }).join(', ')));
    head.appendChild(dl);
    var b1 = el('button', 'q-edit', '수정'); b1.type = 'button'; b1.dataset.qEdit = '1'; b1.setAttribute('aria-label', '선택 서비스 수정');
    head.appendChild(b1); sumBox.appendChild(head);
    var groups = answers().filter(function (g) { return g.rows.length; });
    var box = el('div', 'q-sum-row');
    var inner = el('div', 'q-sum-groups');
    if (!groups.length) inner.appendChild(el('p', 'q-sum-empty', '세부 내용은 비워 두셨습니다. 상담하면서 함께 정리해 드립니다.'));
    groups.forEach(function (g) {
      inner.appendChild(el('h3', 'q-sum-h', g.title));
      var d = el('dl', 'q-sum-dl');
      g.rows.forEach(function (r) { d.appendChild(el('dt', '', r[0])); d.appendChild(el('dd', '', r[1])); });
      inner.appendChild(d);
    });
    box.appendChild(inner);
    var b2 = el('button', 'q-edit', '수정'); b2.type = 'button'; b2.dataset.qEdit = '2'; b2.setAttribute('aria-label', '세부 내용 수정');
    box.appendChild(b2); sumBox.appendChild(box);
    var n = memo().length;
    sumBox.appendChild(el('p', 'q-count' + (n > MAX ? ' is-over' : ''), '문의 내용 ' + n.toLocaleString() + ' / ' + MAX.toLocaleString() + '자'));
  }

  // 임시 저장·복원(이 탭에서만)
  function save() {
    if (done) return;
    var data = {};
    [].forEach.call(form.elements, function (x) {
      if (!x.name || x.name === '_honey' || x.type === 'submit' || x.type === 'button') return;
      if (x.type === 'checkbox' || x.type === 'radio') { if (x.checked) (data[x.name] = data[x.name] || []).push(x.value); }
      else if (x.value) data[x.name] = x.value;
    });
    try { sessionStorage.setItem(STORE, JSON.stringify(data)); } catch (e) {}
  }
  function restore() {
    var data; try { data = JSON.parse(sessionStorage.getItem(STORE) || 'null'); } catch (e) {}
    if (!data) return false;
    [].forEach.call(form.elements, function (x) {
      if (!x.name || !(x.name in data)) return;
      if (x.type === 'checkbox' || x.type === 'radio') x.checked = [].concat(data[x.name]).indexOf(x.value) > -1;
      else x.value = data[x.name];
    });
    return true;
  }
  form.addEventListener('input', function () { save(); if (current === 2) updateCount(); msg(current, ''); });
  form.addEventListener('change', function (e) {
    save();
    syncTrip();
    if (e.target.name === 'service') { syncBlocks(); msg(1, ''); }
    if (current === 2) updateCount();
  });

  // 포트폴리오에서 넘어온 분야 미리 선택
  restore();
  var pre = new URLSearchParams(location.search).get('service');
  if (pre) pre.split(',').forEach(function (id) {
    var box = form.querySelector('input[name="service"][value="' + (/^[a-z]+$/.test(id) ? id : '_') + '"]');
    if (box) box.checked = true;
  });
  syncTrip();
  if (pre) save();

  // 전송
  var submitBtn = app.querySelector('[data-q-submit]');
  var fallback = app.querySelector('[data-q-fallback]');
  var sending = false;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending || done) return;
    var block = canGo(3);
    if (block) { go(3); return; }
    var name = form.elements['업체명'], tel = form.elements['연락처'], email = form.elements['이메일'], agree = form.elements['개인정보 수집·이용 동의'];
    if (!name.value.trim()) { msg(3, '업체명을 입력해 주세요.'); name.focus(); return; }
    if (!tel.value.trim()) { msg(3, '연락처를 입력해 주세요.'); tel.focus(); return; }
    if (email.value.trim() && !email.checkValidity()) { msg(3, '이메일 주소 형식을 확인해 주세요.'); email.focus(); return; }
    if (!agree.checked) { msg(3, '개인정보 수집·이용에 동의해 주세요.'); agree.focus(); return; }
    var text = memo();
    if (text.length > MAX) { go(2); return; }
    if (typeof window.mtContactSend !== 'function') { fail(); return; }
    sending = true; submitBtn.disabled = true; submitBtn.setAttribute('aria-busy', 'true');
    fallback.hidden = true; msg(3, '보내는 중입니다…');
    window.mtContactSend({ '업체명': name.value.trim(), '연락처': tel.value.trim(), '이메일': email.value.trim(), '메모': text },
      '[망고트리 AI+ 견적문의]', form.elements._honey.value)
      .then(function () {
        done = true;
        try { sessionStorage.removeItem(STORE); } catch (e) {}
        form.hidden = true;
        app.querySelector('.q-progress').hidden = true;
        var d = app.querySelector('[data-q-done]'); d.hidden = false; d.focus();
        history.replaceState(null, '', location.pathname + location.search + '#quote');
      }, fail)
      .then(function () { sending = false; submitBtn.disabled = false; submitBtn.removeAttribute('aria-busy'); });
  });
  function fail() {
    var info = window.mtContactInfo || { TEL: '1588-6386', TO: 'mtree712@naver.com' };
    msg(3, '지금은 전송하지 못했습니다. 잠시 후 다시 시도하시거나 대표전화 ' + info.TEL + ' 또는 ' + info.TO + '로 연락해 주세요.');
    fallback.hidden = false;
  }
  // 게시판에 옮겨 적을 수 있도록 문의 내용 복사
  app.querySelector('[data-q-copy]').addEventListener('click', function (e) {
    var b = e.currentTarget, text = memo();
    var ok = function () { b.textContent = '복사했습니다'; setTimeout(function () { b.textContent = '문의 내용 복사'; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () {});
  });

  // 시작: 해시에 단계가 있어도 조건을 못 갖췄으면 그 앞 단계로
  app.hidden = false;
  var start = stepFromHash();
  if (canGo(start)) start = canGo(start);
  if (/^#quote-/.test(location.hash) || start > 1) history.replaceState({ q: start }, '', '#quote-' + start);
  render(start, false);
  // 첫 화면 「견적 신청하기」·하단 「제작문의」: 주소 기록 없이 신청서로 이동(진행 중인 단계 유지)
  [].forEach.call(document.querySelectorAll('[data-q-start]'), function (startBtn) { startBtn.addEventListener('click', function (e) {
    e.preventDefault();
    var t = app.querySelector('[data-q-step="' + current + '"] .q-legend');
    app.scrollIntoView({ behavior: 'smooth', block: 'start' });
    t.tabIndex = -1; t.focus({ preventScroll: true });
  }); });
})();
