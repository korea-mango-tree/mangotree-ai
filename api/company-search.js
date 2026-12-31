// 기업 검색 API (Vercel Serverless Function 형식)
// GET /api/company-search?q=기업명|사업자등록번호|법인등록번호[&more=1][&limit=10]
//
// 1순위 금융위원회 기업기본정보(기업개요조회) → 결과가 부족하면 2순위 비즈노 무료 API로 보완한다.
// 네이버 검색 키가 있으면 지역(업체) 검색을 후보에 더하고, 웹문서는 판매·예약·SNS 채널 추정에만 쓴다 (웹문서·인물·뉴스는 후보로 내보내지 않는다).
// 후보는 사업자등록번호가 같을 때만 합치고(이름만으로 합치지 않음), 기업명 일치도로 정렬한다.
//
// 필요한 환경 변수 (모두 서버에만 둔다 — 브라우저 코드·저장소·로그에 넣지 않는다)
//   DATA_GO_KR_API_KEY   : 공공데이터포털 인증키 (금융위원회_기업기본정보 15043184 활용신청 필요, Decoding 값 권장 — Encoding 값도 한 번 풀어 쓴다)
//   BIZNO_API_KEY        : 비즈노 무료 API 키 (https://api.bizno.net 회원 키)
//   BIZNO_DAILY_SAFE_LIMIT : 비즈노 하루 사용 상한 (기본 180, 무료 한도 200 중 20은 관리자 시험용)
//   UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN : (선택) 비즈노 하루 호출 수를 인스턴스 사이에서 원자적으로 센다. 없으면 인스턴스 메모리로 센다
//   COMPANY_SEARCH_LIMIT : 돌려줄 후보 수 기본값 (기본 10, 최대 20)
//   COMPANY_API_TIMEOUT  : 외부 API 시간 제한 ms (기본 5000)
//   COMPANY_CACHE_ENABLED: 1일 때만 CDN 캐시 (비즈노 저장·재노출 조건 확인 전에는 끄고 둔다)
//   NAVER_CLIENT_ID, NAVER_CLIENT_SECRET : (선택) 네이버 검색 API
//   ALLOWED_ORIGINS : 호출을 허용할 사이트 주소, 쉼표로 구분 (예: https://korea-mango-tree.github.io)
//
// 확인한 사실 (2026-12-23)
//   금융위원회: 공공데이터포털 페이지의 Swagger 명세 — GET https://apis.data.go.kr/1160100/service/GetCorpBasicInfoService_V2/getCorpOutline_V2,
//     요청 ServiceKey·pageNo·numOfRows·resultType(필수), corpNm·crno(선택). 응답 response.header.resultCode('00' 정상)·body.items.item.
//     등록 안 된 키는 HTTP 403 + OpenAPI_ServiceResponse returnReasonCode 30. 무료, 이용허락범위 제한 없음, 개발계정 하루 10,000건, 갱신 일 1회.
//   비즈노: GET https://bizno.net/api/fapi 가 JSON {resultCode, resultMsg, totalCount, items}로 답한다 (가짜 키 → resultCode -1 "미등록 사용자입니다.").
//     무료 1일 200건, 출력 사업자등록번호·상호명·사업자상태·과세유형. 상세 문서는 로그인 뒤에만 있다.
// 확인 못 함 (실제 키로 한 번 확인 후 맞출 것)
//   비즈노 검색 구분값 gb(1 사업자번호·2 법인번호·3 상호명), 결과 칸 이름(company·bno·cno·bstt·taxtype), resultCode -2·-3의 뜻, 하루 한도 초기화 시각.
//   금융위원회 corpNm이 부분 일치인지 정확히 일치인지.

const NAVER = 'https://openapi.naver.com/v1/search/';
const FSC_URL = 'https://apis.data.go.kr/1160100/service/GetCorpBasicInfoService_V2/getCorpOutline_V2';
const BIZNO_URL = 'https://bizno.net/api/fapi';
const BIZNO_GB = { business_number: '1', corporation_number: '2', company_name: '3' };
const MAX_BODY = 1000000;
// 요청 한 번의 전체 시간 예산 — 화면은 15초를 기다린다 (금융위원회 → 비즈노가 차례로 돌아도 그 안에 끝나게)
const TOTAL_BUDGET_MS = 10000;
const MIN_BIZNO_MS = 1500;

function strip(s) {
  return String(s == null ? '' : s)
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
const text = (v, max) => strip(typeof v === 'string' || typeof v === 'number' ? v : '').slice(0, max || 200) || null;
const digits = (v) => String(v == null ? '' : v).replace(/\D/g, '');
const intEnv = (v, def, lo, hi) => { const n = Number(v); return v !== undefined && v !== '' && Number.isInteger(n) && n >= lo && n <= hi ? n : def; };

function host(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch (_) { return ''; }
}

// 웹문서 주소로 판매·예약·SNS 채널을 구분한다. 진단 기본 정보 자동 선택에 쓰인다.
const CHANNEL_HOSTS = [
  ['store', /(^|\.)(smartstore\.naver\.com|brand\.naver\.com|coupang\.com|11st\.co\.kr|gmarket\.co\.kr|auction\.co\.kr|ssg\.com|kurly\.com|cafe24\.com|imweb\.me)$/],
  ['booking', /(^|\.)(booking\.naver\.com|yanolja\.com|yeogi\.com|goodchoice\.kr|airbnb\.co\.kr|airbnb\.com|booking\.com|catchtable\.co\.kr|myrealtrip\.com)$/],
  ['sns', /(^|\.)(instagram\.com|blog\.naver\.com|facebook\.com|youtube\.com|tiktok\.com)$/],
];
function channelOf(h) {
  const hit = CHANNEL_HOSTS.find(([, re]) => re.test(h));
  return hit ? hit[0] : '';
}

// ---- 검색어 판별·정규화 ----
const LEGAL_FORM = /주식회사|유한책임회사|유한회사|합자회사|합명회사|\(\s*주\s*\)|\(\s*유\s*\)|㈜|㈲/g;
function normalizeName(name) {
  return String(name || '').normalize('NFKC').replace(LEGAL_FORM, '').replace(/[\s·.,'"-]/g, '').toLowerCase().trim();
}
function detectType(q) {
  if (!/^[\d\s-]+$/.test(q)) return 'company_name';
  const d = digits(q);
  if (d.length === 10) return 'business_number';
  if (d.length === 13) return 'corporation_number';
  // "1004"처럼 숫자로만 된 짧은 상호는 이름으로 찾는다. 7자리 이상인데 10·13자리가 아니면 번호를 잘못 넣은 것으로 본다
  return d.length < 7 ? 'company_name' : 'invalid_number';
}
// 조회용 이름: 주식회사·(주) 같은 법인 형태를 떼어 낸다 (남는 글자가 2자 미만이면 원래대로)
function queryName(q) {
  const s = String(q || '').normalize('NFKC').replace(LEGAL_FORM, ' ').replace(/\s+/g, ' ').trim();
  return s.length >= 2 ? s : q;
}
// 웹문서 제목·요약에 섞인 사업자번호·전화번호 같은 7자리 이상 숫자는 가린다
function maskNumbers(s) {
  return String(s || '').replace(/\d[\d\s.-]{5,}\d/g, (m) => (digits(m).length >= 7 ? '[번호 생략]' : m));
}
function maskBizno(d) {
  return d && d.length === 10 ? d.slice(0, 3) + '-**-*****' : null;
}
function ymd(v) {
  const d = digits(v);
  if (d.length !== 8) return null;
  const y = +d.slice(0, 4), m = +d.slice(4, 6), day = +d.slice(6, 8);
  if (y < 1800 || m < 1 || m > 12 || day < 1 || day > 31) return null;
  return d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8);
}
// 홈페이지 칸은 "www.example.co.kr"처럼 오는 일이 많다 — http(s) 주소로만 받는다
function homepage(v) {
  let s = text(v, 200);
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) {
    if (!/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/?#]\S*)?$/i.test(s)) return '';
    s = 'https://' + s;
  }
  try {
    const u = new URL(s);
    return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.href : '';
  } catch (_) { return ''; }
}

// ---- 외부 호출 공통 ----
async function getText(url, timeout, headers) {
  const res = await fetch(url, { headers: Object.assign({ accept: 'application/json' }, headers || {}), redirect: 'error', signal: AbortSignal.timeout(timeout) });
  const body = await res.text();
  if (body.length > MAX_BODY) return { status: res.status, body: null };
  return { status: res.status, body };
}
const failure = (code) => ({ ok: false, code });
const thrown = (e) => failure(e && e.name === 'TimeoutError' ? 'timeout' : 'unavailable');

// ---- 금융위원회 기업개요조회 ----
function serviceKey(raw) {
  const s = String(raw || '').trim();
  try { return /%[0-9A-Fa-f]{2}/.test(s) ? decodeURIComponent(s) : s; } catch (_) { return s; }
}
function parseFsc(status, body) {
  const s = String(body || '');
  if (/SERVICE_KEY_IS_NOT_REGISTERED|SERVICE_ACCESS_DENIED|UNREGISTERED_IP|DEADLINE_HAS_EXPIRED|returnReasonCode"?\s*[:>]\s*"?(?:20|30|31|32)\b/i.test(s)) return failure('auth');
  if (/LIMITED_NUMBER_OF_SERVICE_REQUESTS|returnReasonCode"?\s*[:>]\s*"?22\b/i.test(s)) return failure('quota');
  if (status === 401 || status === 403) return failure('auth');
  if (status === 429) return failure('quota');
  if (status < 200 || status >= 300) return failure('upstream');
  let data;
  try { data = JSON.parse(s); } catch (_) { return failure('schema'); }
  const header = data && data.response && data.response.header, payload = data && data.response && data.response.body;
  if (!header || typeof header !== 'object') return failure('schema');
  const code = String(header.resultCode == null ? '' : header.resultCode);
  if (code === '03') return { ok: true, items: [] };
  if (code !== '00') return failure(/^(?:20|30|31|32)$/.test(code) ? 'auth' : code === '22' ? 'quota' : 'upstream');
  if (!payload || typeof payload !== 'object') return failure('schema');
  // 결과가 없을 때 items가 '' 또는 {}로 올 수 있다
  const items = payload.items;
  const list = items === '' || items == null || (typeof items === 'object' && !Array.isArray(items) && items.item == null) ? [] : items.item;
  const rows = Array.isArray(list) ? list : list && typeof list === 'object' ? [list] : null;
  if (!rows) return failure('schema');
  // 같은 법인이 여러 기록으로 올 수 있다 — 법인등록번호가 같으면 가장 최근 변경분 하나만
  const byCrno = new Map(), rest = [];
  for (const r of rows) {
    const c = mapFsc(r);
    if (!c) continue;
    if (!c._crno) { rest.push(c); continue; }
    const prev = byCrno.get(c._crno);
    if (!prev || c._changed > prev._changed) byCrno.set(c._crno, c);
  }
  return { ok: true, items: [...byCrno.values(), ...rest] };
}
function mapFsc(r) {
  if (!r || typeof r !== 'object') return null;
  const name = text(r.corpNm, 100);
  if (!name) return null;
  const bizno = digits(r.bzno), crno = digits(r.crno), employees = digits(r.enpEmpeCnt);
  return {
    name,
    name_en: text(r.corpEnsnNm, 120),
    ceo: text(r.enpRprFnm, 60),
    address: text(r.enpBsadr, 150),
    category: text(r.sicNm, 80) || text(r.enpMainBizNm, 80),
    url: homepage(r.enpHmpgUrl),
    established: ymd(r.enpEstbDt),
    // 0은 실제 0명인지 미집계인지 알 수 없어 미확인(null)으로 둔다
    employees: employees && Number(employees) > 0 && employees.length <= 7 ? Number(employees) : null,
    market: text(r.corpRegMrktDcdNm, 20),
    sme: r.smenpYn === 'Y' ? true : r.smenpYn === 'N' ? false : null,
    status: null, tax_type: null,
    sources: ['FSC'],
    _bizno: bizno.length === 10 ? bizno : '',
    _crno: crno.length === 13 ? crno : '',
    _changed: String(r.fssCorpChgDtm || r.lastOpegDt || ''),
  };
}
async function searchFsc(type, q, env, timeout) {
  const key = serviceKey(env.DATA_GO_KR_API_KEY);
  if (!key) return null;
  if (type === 'business_number') return null; // 공식 요청변수에 사업자등록번호가 없다
  const url = new URL(FSC_URL);
  const params = { serviceKey: key, pageNo: '1', numOfRows: '20', resultType: 'json' };
  if (type === 'corporation_number') params.crno = digits(q); else params.corpNm = queryName(q);
  url.search = new URLSearchParams(params).toString();
  try {
    const r = await getText(url, timeout);
    return r.body == null ? failure('schema') : parseFsc(r.status, r.body);
  } catch (e) { return thrown(e); }
}

// ---- 비즈노 ----
const memoryUsage = new Map();
function kstDate(now) { return new Date(now + 9 * 3600 * 1000).toISOString().slice(0, 10); }
// 하루 상한을 넘기지 않도록 외부 호출 직전에 자리를 먼저 확보한다 (Upstash가 있으면 원자적 INCR, 없으면 인스턴스 메모리)
async function takeBiznoSlot(env, now) {
  const limit = intEnv(env.BIZNO_DAILY_SAFE_LIMIT, 180, 0, 200);
  const key = 'company-search:bizno:' + kstDate(now);
  const url = String(env.UPSTASH_REDIS_REST_URL || '').trim(), token = String(env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (/^https:\/\//.test(url) && token) {
    try {
      const res = await fetch(url.replace(/\/$/, '') + '/pipeline', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(2000),
        headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
        body: JSON.stringify([['INCR', key], ['EXPIRE', key, '172800']]),
      });
      const out = await res.json();
      const count = Array.isArray(out) && out[0] ? Number(out[0].result) : NaN;
      if (res.ok && Number.isFinite(count)) return count <= limit;
    } catch (_) { /* 저장소 장애 → 아래 메모리 계산으로 */ }
  }
  for (const k of memoryUsage.keys()) if (k !== key) memoryUsage.delete(k);
  const count = (memoryUsage.get(key) || 0) + 1;
  memoryUsage.set(key, count);
  return count <= limit;
}
function parseBizno(status, body) {
  if (status === 401 || status === 403) return failure('auth');
  if (status === 429) return failure('quota');
  if (status < 200 || status >= 300) return failure('upstream');
  let data;
  try { data = JSON.parse(String(body || '')); } catch (_) { return failure('schema'); }
  if (!data || typeof data !== 'object' || !('resultCode' in data)) return failure('schema');
  const code = Number(data.resultCode);
  if (code !== 0) return failure(code === -1 ? 'auth' : code === -3 ? 'quota' : code === -2 ? 'invalid' : 'upstream');
  const list = data.items === '' || data.items == null ? [] : data.items;
  const rows = Array.isArray(list) ? list : list && typeof list === 'object' ? [list] : null;
  if (!rows) return failure('schema');
  return { ok: true, items: rows.map(mapBizno).filter(Boolean) };
}
function mapBizno(r) {
  if (!r || typeof r !== 'object') return null;
  const name = text(r.company, 100);
  if (!name) return null;
  const bizno = digits(r.bno), crno = digits(r.cno);
  return {
    name, name_en: null, ceo: null, address: null, category: null, url: '', established: null, employees: null, market: null, sme: null,
    status: text(r.bstt, 30), tax_type: text(r.taxtype, 40),
    sources: ['BIZNO'],
    _bizno: bizno.length === 10 ? bizno : '',
    _crno: crno.length === 13 ? crno : '',
  };
}
async function searchBizno(type, q, env, timeout, now, deadline) {
  const key = String(env.BIZNO_API_KEY || '').trim();
  if (!key) return null;
  // 금융위원회가 오래 걸려 남은 시간이 거의 없으면 하루 한도를 쓰지 않고 넘긴다
  if (deadline - Date.now() < MIN_BIZNO_MS) return failure('timeout');
  if (!(await takeBiznoSlot(env, now))) return failure('daily_limit');
  const url = new URL(BIZNO_URL);
  url.search = new URLSearchParams({ key, gb: BIZNO_GB[type], q: type === 'company_name' ? queryName(q) : digits(q), type: 'json' }).toString();
  try {
    const r = await getText(url, Math.max(MIN_BIZNO_MS, Math.min(timeout, deadline - Date.now())));
    return r.body == null ? failure('schema') : parseBizno(r.status, r.body);
  } catch (e) { return thrown(e); }
}

// ---- 네이버 (선택) ----
async function naver(kind, q, display, env, timeout) {
  const url = NAVER + kind + '.json?display=' + display + '&query=' + encodeURIComponent(q);
  const r = await getText(url, timeout, { 'X-Naver-Client-Id': env.NAVER_CLIENT_ID, 'X-Naver-Client-Secret': env.NAVER_CLIENT_SECRET });
  if (r.status < 200 || r.status >= 300 || r.body == null) throw new Error(kind + ' ' + r.status);
  const items = JSON.parse(r.body).items;
  return Array.isArray(items) ? items : [];
}
function mapNaver(it) {
  const name = text(it && it.title, 100);
  if (!name) return null;
  return {
    name, name_en: null, ceo: null, address: text(it.roadAddress || it.address, 150), category: text(it.category, 80),
    url: homepage(it.link), established: null, employees: null, market: null, sme: null, status: null, tax_type: null,
    sources: ['NAVER'], _bizno: '', _crno: '',
  };
}

// ---- 합치기·정렬 ----
// 사업자등록번호가 같을 때만 합친다. 먼저 온 값(금융위원회)을 빈 값으로 덮어쓰지 않는다.
function merge(lists) {
  const out = [], byBizno = new Map(), seen = new Set();
  for (const list of lists) for (const c of list) {
    if (c._bizno && byBizno.has(c._bizno)) {
      const base = byBizno.get(c._bizno);
      for (const k of Object.keys(c)) if (k !== 'sources' && (base[k] == null || base[k] === '') && c[k] != null && c[k] !== '') base[k] = c[k];
      base.sources = [...new Set(base.sources.concat(c.sources))];
      continue;
    }
    if (c._bizno) byBizno.set(c._bizno, c);
    else {
      const key = c.sources[0] + '|' + normalizeName(c.name) + '|' + (c.address || '') + '|' + (c._crno || '');
      if (seen.has(key)) continue;
      seen.add(key);
    }
    out.push(c);
  }
  return out;
}
const isClosed = (c) => /폐업/.test(c.status || '');
function score(c, q, type) {
  let s = 0;
  const qd = digits(q);
  if (type === 'business_number' && c._bizno === qd) s += 200;
  if (type === 'corporation_number' && c._crno === qd) s += 200;
  const n = normalizeName(c.name), t = normalizeName(q);
  if (type === 'company_name' && t) s += n === t ? 100 : n.startsWith(t) ? 70 : n.includes(t) ? 40 : 0;
  if (/계속/.test(c.status || '')) s += 20;
  if (c.ceo && c.address) s += 10;
  if (isClosed(c)) s -= 100;
  return s;
}
const SOURCE_LABEL = { FSC: '금융위원회 기업기본정보', BIZNO: '비즈노 사업자정보', NAVER: '네이버 지역 검색' };
function publicCompany(c) {
  return {
    name: c.name, name_en: c.name_en || null, ceo: c.ceo || null,
    category: c.category || '', address: c.address || '', url: c.url || '',
    source: c.sources.map((s) => SOURCE_LABEL[s]).join(' · '), sources: c.sources,
    business_number_masked: maskBizno(c._bizno),
    status: c.status || null, closed: isClosed(c), tax_type: c.tax_type || null,
    established: c.established || null, employees: c.employees == null ? null : c.employees,
    market: c.market || null, sme: c.sme == null ? null : c.sme,
    channels: c.channels || [],
  };
}

// 동일 검색어가 동시에 들어오면 외부 호출을 한 번으로 합친다
const inflight = new Map();
function once(key, fn) {
  if (inflight.has(key)) return inflight.get(key);
  const p = Promise.resolve().then(fn).finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

async function search(q, type, opts, env, now) {
  const timeout = intEnv(env.COMPANY_API_TIMEOUT, 5000, 1000, 8000);
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  const hasNaver = !!(env.NAVER_CLIENT_ID && env.NAVER_CLIENT_SECRET);
  const naverJobs = hasNaver && type === 'company_name'
    ? Promise.allSettled([naver('local', q, 5, env, timeout), naver('webkr', q, 10, env, timeout)])
    : Promise.resolve(null);
  const fsc = await searchFsc(type, q, env, timeout);
  const fscItems = fsc && fsc.ok ? fsc.items : [];
  const t = normalizeName(q);
  const exact = fscItems.some((c) => type === 'company_name' ? normalizeName(c.name) === t : c._crno === digits(q));
  // 비즈노는 하루 200건이라 결과가 모자랄 때만 부른다: 사용자가 더 찾기를 누름, 사업자번호 검색, 금융위원회 실패,
  // 정확히 맞는 기업 없음, 이름 검색인데 3곳보다 적음. 법인번호로 정확히 찾았으면 한 곳으로 끝이라 부르지 않는다
  const needBizno = opts.more || type === 'business_number' || !fsc || !fsc.ok || !exact || (type === 'company_name' && fscItems.length < 3);
  const bizno = needBizno ? await searchBizno(type, q, env, timeout, now, deadline) : null;
  const biznoAvailable = !!String(env.BIZNO_API_KEY || '').trim();
  const nv = await naverJobs;
  const local = nv && nv[0].status === 'fulfilled' ? nv[0].value.map(mapNaver).filter(Boolean) : [];
  const web = nv && nv[1].status === 'fulfilled' ? nv[1].value : [];
  const providers = { fsc, bizno, naver: nv ? (nv[0].status === 'fulfilled' ? { ok: true } : failure('unavailable')) : null };
  return { fscItems, biznoItems: bizno && bizno.ok ? bizno.items : [], local, web, providers, biznoSkipped: biznoAvailable && !needBizno };
}

// 사용자별(주소별) 분당 10회 — 인스턴스 메모리 기준
const hits = new Map();
function allow(ip, now) {
  const minute = Math.floor(now / 60000), key = ip + '|' + minute;
  if (hits.size > 5000) hits.clear();
  const n = (hits.get(key) || 0) + 1;
  hits.set(key, n);
  return n <= 10;
}

async function handler(req, res, deps) {
  const env = (deps && deps.env) || process.env;
  const now = deps && deps.now ? deps.now() : Date.now();
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const origin = (req.headers && req.headers.origin) || '';
  if (allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'method_not_allowed' });

  const query = req.query || {};
  const q = strip(String(query.q || '')).normalize('NFKC').slice(0, 50);
  if (q.length < 2) return res.status(400).json({ error: 'query_too_short' });
  const type = detectType(q);
  if (type === 'invalid_number') return res.status(400).json({ error: 'invalid_number' });
  const hasNaver = !!(env.NAVER_CLIENT_ID && env.NAVER_CLIENT_SECRET);
  if (!String(env.DATA_GO_KR_API_KEY || '').trim() && !String(env.BIZNO_API_KEY || '').trim() && !hasNaver) {
    return res.status(503).json({ error: 'search_not_configured' });
  }
  const ip = String((req.headers && (req.headers['x-forwarded-for'] || req.headers['x-real-ip'])) || '').split(',')[0].trim() || 'unknown';
  if (!allow(ip, now)) return res.status(429).json({ error: 'rate_limited' });

  const more = query.more === '1';
  const limit = intEnv(query.limit, intEnv(env.COMPANY_SEARCH_LIMIT, 10, 1, 20), 1, 20);
  const r = await once(type + '|' + q + '|' + (more ? 1 : 0), () => search(q, type, { more }, env, now));

  const attempted = Object.entries(r.providers).filter(([, v]) => v);
  const ok = attempted.filter(([, v]) => v.ok).map(([k]) => k);
  const failed = attempted.filter(([, v]) => !v.ok);
  for (const [name, v] of failed) {
    try { console.warn(JSON.stringify({ event: 'company-search-provider', provider: name, code: v.code })); } catch (_) {}
  }
  res.setHeader('Cache-Control', 'no-store');
  if (!attempted.length) return res.status(503).json({ error: 'search_not_configured' });
  if (!ok.length) return res.status(502).json({ error: 'search_failed', providers: Object.fromEntries(failed.map(([k, v]) => [k, v.code])) });

  const documents = r.web.map((it) => ({
    title: maskNumbers(strip(it.title)), url: it.link, host: host(it.link), channel: channelOf(host(it.link)), description: maskNumbers(strip(it.description)).slice(0, 160),
  }));
  // 동시 요청이 같은 결과를 나눠 쓰므로 복사본을 합친다
  const copy = (list) => list.map((c) => Object.assign({}, c, { sources: c.sources.slice() }));
  const companies = merge([copy(r.fscItems), copy(r.biznoItems), copy(r.local)]);
  // 이름이 일치하는 웹문서로 판매·예약·SNS 채널을 찾고, 홈페이지가 없으면 일반 사이트를 홈페이지 후보로 붙인다 (웹문서 자체는 후보로 내보내지 않는다)
  companies.forEach((c) => {
    const related = documents.filter((d) => d.title.includes(c.name));
    c.channels = [...new Set(related.map((d) => d.channel).filter(Boolean))];
    if (!c.url) { const site = related.find((d) => !d.channel); if (site) c.url = site.url; }
  });
  const order = { FSC: 0, BIZNO: 1, NAVER: 2 };
  const ranked = companies.map((c, i) => ({ c, i, s: score(c, q, type) }))
    .sort((a, b) => b.s - a.s || order[a.c.sources[0]] - order[b.c.sources[0]] || a.i - b.i)
    .slice(0, limit).map((x) => publicCompany(x.c));

  // 일부 출처가 실패한 결과는 저장하지 않는다 (잠깐의 장애가 하루 넘게 굳지 않게)
  if (env.COMPANY_CACHE_ENABLED === '1' && !failed.length) res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
  return res.status(200).json({
    query: q, type, companies: ranked, documents: documents.slice(0, 5),
    sources: ok, partial: failed.length > 0,
    providers: Object.fromEntries(failed.map(([k, v]) => [k, v.code])),
    more: r.biznoSkipped, checked_at: new Date(now).toISOString(),
  });
}

module.exports = handler;
module.exports._internal = { allow, search, publicCompany, normalizeName, detectType, queryName, maskNumbers, maskBizno, parseFsc, parseBizno, merge, score, takeBiznoSlot, memoryUsage, hits, inflight };
