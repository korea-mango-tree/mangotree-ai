// 기업 검색 API 테스트 — 네트워크 없이 가짜 응답으로만 돈다.
// 실행: node --test tools/company-search.test.js
// 아래 기업·번호는 모두 가상 값이다.
const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/company-search.js');
const { normalizeName, detectType, queryName, maskNumbers, maskBizno, parseFsc, parseBizno, merge, memoryUsage, hits } = handler._internal;

const FSC_KEY = 'fsc-test-key-000';
const BIZNO_KEY = 'bizno-test-key-000';
const baseEnv = { DATA_GO_KR_API_KEY: FSC_KEY, BIZNO_API_KEY: BIZNO_KEY };

function fscRow(over) {
  return Object.assign({
    crno: '1101110000001', corpNm: '주식회사 가상테크', corpEnsnNm: 'GASANG TECH', enpRprFnm: '김가상', bzno: '1234567890',
    enpBsadr: '강원특별자치도 춘천시 가상로 1', enpDtadr: '2층', enpHmpgUrl: 'www.gasang.example', enpTlno: '033-000-0000',
    enpEstbDt: '20150102', enpEmpeCnt: '30', sicNm: '응용 소프트웨어 개발 및 공급업', corpRegMrktDcdNm: '기타', smenpYn: 'Y',
    fssCorpChgDtm: '20261201000000',
  }, over || {});
}
const fscBody = (rows, code = '00') => JSON.stringify({ response: { header: { resultCode: code, resultMsg: 'NORMAL SERVICE.' },
  body: { numOfRows: '20', pageNo: '1', totalCount: String(rows.length), items: rows.length ? { item: rows.length === 1 ? rows[0] : rows } : '' } } });
const biznoBody = (items, code = 0) => JSON.stringify({ resultCode: code, resultMsg: '', totalCount: items.length, items: items.length ? items : '' });

let calls = [];
function stubFetch(routes) {
  calls = [];
  global.fetch = async (url) => {
    const u = new URL(String(url));
    calls.push(u);
    const route = routes[u.hostname];
    if (!route) throw new Error('unexpected host ' + u.hostname);
    const r = await route(u);
    if (r instanceof Error) throw r;
    return new Response(r.body, { status: r.status || 200, headers: { 'content-type': 'application/json' } });
  };
}
let ipSeq = 0;
async function call(query, env = baseEnv) {
  let status = 0, body = null; const headers = {};
  const res = {
    setHeader: (k, v) => { headers[k.toLowerCase()] = v; },
    status(s) { status = s; return this; },
    json(b) { body = b; return this; },
    end() { return this; },
  };
  await handler({ method: 'GET', headers: { 'x-forwarded-for': '10.0.0.' + (++ipSeq % 250) }, query }, res, { env });
  return { status, body, headers, raw: JSON.stringify(body) };
}
test.beforeEach(() => { memoryUsage.clear(); hits.clear(); });

test('검색어 판별과 법인 표기 정규화', () => {
  assert.equal(detectType('망고트리'), 'company_name');
  assert.equal(detectType('123-45-67890'), 'business_number');
  assert.equal(detectType('1234567890'), 'business_number');
  assert.equal(detectType('110111-1234567'), 'corporation_number');
  assert.equal(detectType('1004'), 'company_name', '숫자로만 된 짧은 상호는 이름으로 찾는다');
  assert.equal(detectType('12345678'), 'invalid_number');
  assert.equal(normalizeName('㈜망고트리'), normalizeName('주식회사 망고트리'));
  assert.equal(normalizeName('(주) 망고트리'), '망고트리');
  assert.equal(queryName('㈜망고트리'), '망고트리');
  assert.equal(queryName('주식회사 망고 트리'), '망고 트리');
  assert.equal(queryName('(주)A'), '(주)A', '남는 글자가 너무 짧으면 그대로');
  assert.equal(maskNumbers('사업자등록번호 123-45-67890 · 전화 02-123-4567 · 2024년 3층'), '사업자등록번호 [번호 생략] · 전화 [번호 생략] · 2024년 3층');
  assert.equal(maskBizno('1234567890'), '123-**-*****');
  assert.equal(maskBizno('123'), null);
});

test('금융위원회 응답: 같은 법인의 여러 기록은 최근 것 하나, 항목 하나·빈 결과·오류 코드', () => {
  const r = parseFsc(200, fscBody([fscRow({ fssCorpChgDtm: '20200101000000', enpEmpeCnt: '10' }), fscRow()]));
  assert.equal(r.ok, true);
  assert.equal(r.items.length, 1);
  assert.equal(r.items[0].employees, 30);
  assert.equal(r.items[0].established, '2015-01-02');
  assert.equal(r.items[0].url, 'https://www.gasang.example/');
  assert.equal(parseFsc(200, fscBody([fscRow()])).items.length, 1);
  assert.deepEqual(parseFsc(200, fscBody([])).items, []);
  assert.deepEqual(parseFsc(200, fscBody([], '03')).items, []);
  const emptyObject = JSON.stringify({ response: { header: { resultCode: '00' }, body: { totalCount: 0, items: {} } } });
  assert.deepEqual(parseFsc(200, emptyObject).items, [], 'items가 {}여도 결과 없음');
  assert.equal(parseFsc(200, fscBody([fscRow({ enpEmpeCnt: '0' })])).items[0].employees, null);
  // 공공데이터포털 게이트웨이 오류 형식 (2026-12-23 가짜 키로 확인한 모양)
  const gateway = (code, msg) => JSON.stringify({ OpenAPI_ServiceResponse: { cmmMsgHeader: { errMsg: msg, returnAuthMsg: msg, returnReasonCode: code } } });
  assert.equal(parseFsc(403, gateway('30', 'SERVICE_KEY_IS_NOT_REGISTERED_ERROR')).code, 'auth');
  assert.equal(parseFsc(200, gateway('22', 'LIMITED_NUMBER_OF_SERVICE_REQUESTS_EXCEEDS_ERROR')).code, 'quota');
  assert.equal(parseFsc(200, '<html>').code, 'schema');
  assert.equal(parseFsc(503, 'oops').code, 'upstream');
});

test('비즈노 응답: 미등록 키·한도·빈 결과', () => {
  assert.equal(parseBizno(200, JSON.stringify({ resultCode: -1, resultMsg: '미등록 사용자입니다.', totalCount: 0, items: '' })).code, 'auth');
  assert.equal(parseBizno(200, biznoBody([], -3)).code, 'quota');
  assert.deepEqual(parseBizno(200, biznoBody([])).items, []);
  const r = parseBizno(200, biznoBody([{ company: '가상상회', bno: '987-65-43210', bstt: '계속사업자', taxtype: '부가가치세 일반과세자' }]));
  assert.equal(r.items[0]._bizno, '9876543210');
  assert.equal(r.items[0].status, '계속사업자');
});

test('금융위원회에 정확히 맞는 기업이 3곳 이상이면 비즈노를 부르지 않고 더 찾기를 알린다', async () => {
  stubFetch({ 'apis.data.go.kr': () => ({ body: fscBody([fscRow(), fscRow({ crno: '1101110000002', bzno: '1234567891', corpNm: '가상테크' }), fscRow({ crno: '1101110000003', bzno: '1234567892', corpNm: '가상테크 서비스' })]) }) });
  const r = await call({ q: '가상테크' });
  assert.equal(r.status, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].searchParams.get('corpNm'), '가상테크');
  assert.equal(calls[0].searchParams.get('resultType'), 'json');
  assert.equal(r.body.more, true);
  assert.deepEqual(r.body.sources, ['fsc']);
  const top = r.body.companies[0];
  assert.equal(top.ceo, '김가상');
  assert.equal(top.business_number_masked, '123-**-*****');
  assert.equal(top.established, '2015-01-02');
  assert.ok(!/1234567890|1101110000001|033-000-0000/.test(r.raw), '전체 등록번호·전화번호는 내보내지 않는다');
  assert.ok(!r.raw.includes(FSC_KEY));
  assert.equal(r.headers['cache-control'], 'no-store');
});

test('정확히 맞는 기업이 없으면 비즈노로 보완하고 사업자번호가 같으면 합친다', async () => {
  stubFetch({
    'apis.data.go.kr': () => ({ body: fscBody([fscRow()]) }),
    'bizno.net': () => ({ body: biznoBody([{ company: '(주)가상테크', bno: '1234567890', bstt: '계속사업자', taxtype: '일반과세자' }, { company: '가상테크', bno: '5555555555', bstt: '폐업자' }, { company: '가상테크 랩', bno: '6666666666', bstt: '계속사업자' }]) }),
  });
  const r = await call({ q: '가상테크 랩' });
  assert.equal(r.status, 200);
  const bz = calls.find((u) => u.hostname === 'bizno.net');
  assert.equal(bz.searchParams.get('gb'), '3');
  assert.equal(bz.searchParams.get('q'), '가상테크 랩');
  const merged = r.body.companies.find((c) => c.business_number_masked === '123-**-*****');
  assert.deepEqual(merged.sources, ['FSC', 'BIZNO']);
  assert.equal(merged.status, '계속사업자');
  assert.equal(merged.ceo, '김가상');
  assert.equal(r.body.companies[0].name, '가상테크 랩', '정확히 일치한 이름이 맨 위');
  assert.equal(r.body.companies.at(-1).closed, true, '폐업 사업자는 맨 아래');
  assert.equal(r.body.more, false);
  assert.ok(!r.raw.includes(BIZNO_KEY));
});

test('사업자등록번호는 비즈노로만, 법인등록번호는 금융위원회 crno로 찾는다', async () => {
  stubFetch({ 'bizno.net': () => ({ body: biznoBody([{ company: '가상상회', bno: '1234567890', bstt: '계속사업자' }]) }) });
  let r = await call({ q: '123-45-67890' });
  assert.equal(r.status, 200);
  assert.deepEqual(calls.map((u) => u.hostname), ['bizno.net']);
  assert.equal(calls[0].searchParams.get('gb'), '1');
  assert.equal(calls[0].searchParams.get('q'), '1234567890');
  assert.equal(r.body.companies[0].business_number_masked, '123-**-*****');

  stubFetch({ 'apis.data.go.kr': () => ({ body: fscBody([fscRow()]) }), 'bizno.net': () => ({ body: biznoBody([]) }) });
  r = await call({ q: '110111-0000001' });
  assert.equal(calls[0].searchParams.get('crno'), '1101110000001');
  assert.equal(calls[0].searchParams.get('corpNm'), null);
  assert.equal(r.body.type, 'corporation_number');
  assert.deepEqual(calls.map((u) => u.hostname), ['apis.data.go.kr'], '법인번호로 정확히 찾으면 비즈노 한도를 쓰지 않는다');

  // 법인 형태는 떼고 조회한다
  stubFetch({ 'apis.data.go.kr': () => ({ body: fscBody([]) }), 'bizno.net': () => ({ body: biznoBody([]) }) });
  await call({ q: '(주)가상테크' });
  assert.equal(calls.find((u) => u.hostname === 'apis.data.go.kr').searchParams.get('corpNm'), '가상테크');
  assert.equal(calls.find((u) => u.hostname === 'bizno.net').searchParams.get('q'), '가상테크');
});

test('금융위원회가 오래 걸려 시간 예산이 거의 남지 않으면 비즈노 한도를 쓰지 않는다', async () => {
  const realNow = Date.now;
  try {
    stubFetch({
      'apis.data.go.kr': () => { const t = realNow(); Date.now = () => t + 9000; return { body: fscBody([fscRow()]) }; },
      'bizno.net': () => ({ body: biznoBody([]) }),
    });
    const r = await call({ q: '없는이름' });
    assert.equal(r.status, 200);
    assert.equal(calls.filter((u) => u.hostname === 'bizno.net').length, 0);
    assert.equal(r.body.providers.bizno, 'timeout');
    assert.equal(memoryUsage.size, 0, '하루 호출 수를 세지 않는다');
  } finally { Date.now = realNow; }
});

test('웹문서의 사업자번호·전화번호는 가리고, 네이버 지역 검색이 실패하면 결과 없음이 아니라 오류로 알린다', async () => {
  const env = { NAVER_CLIENT_ID: 'id', NAVER_CLIENT_SECRET: 'secret' };
  const web = { items: [{ title: '<b>가상테크</b> 회사 소개', link: 'https://gasang.example/about', description: '사업자등록번호 123-45-67890 · 전화 02-123-4567' }] };
  stubFetch({ 'openapi.naver.com': (u) => (u.pathname.endsWith('local.json') ? { body: JSON.stringify({ items: [{ title: '가상테크', roadAddress: '강원 춘천시 가상로 1', category: '소프트웨어' }] }) } : { body: JSON.stringify(web) }) });
  let r = await call({ q: '가상테크' }, env);
  assert.equal(r.status, 200);
  assert.ok(!/123-45-67890|02-123-4567/.test(r.raw), r.raw);
  assert.match(r.body.documents[0].description, /\[번호 생략\]/);

  stubFetch({ 'openapi.naver.com': (u) => (u.pathname.endsWith('local.json') ? { status: 500, body: 'x' } : { body: JSON.stringify(web) }) });
  r = await call({ q: '가상테크' }, env);
  assert.equal(r.status, 502, '후보를 내는 곳이 실패했으므로 "찾지 못함"으로 보이지 않게');
});

test('캐시를 켜도 일부 출처가 실패한 결과는 저장하지 않는다', async () => {
  const env = Object.assign({}, baseEnv, { COMPANY_CACHE_ENABLED: '1' });
  stubFetch({ 'apis.data.go.kr': () => new Error('down'), 'bizno.net': () => ({ body: biznoBody([{ company: '가상상회', bno: '1234567890', bstt: '계속사업자' }]) }) });
  let r = await call({ q: '가상상회' }, env);
  assert.equal(r.body.partial, true);
  assert.equal(r.headers['cache-control'], 'no-store');

  stubFetch({ 'apis.data.go.kr': () => ({ body: fscBody([fscRow(), fscRow({ crno: '1101110000002', bzno: '1234567891', corpNm: '가상테크' }), fscRow({ crno: '1101110000003', bzno: '1234567892', corpNm: '가상테크 서비스' })]) }) });
  r = await call({ q: '가상테크' }, env);
  assert.equal(r.body.partial, false);
  assert.match(r.headers['cache-control'], /s-maxage=86400/);
});

test('사업자번호가 없으면 이름이 같아도 합치지 않는다', () => {
  const a = { name: '가상테크', sources: ['FSC'], _bizno: '', _crno: '1101110000001' };
  const b = { name: '가상테크', sources: ['BIZNO'], _bizno: '1234567890', _crno: '' };
  assert.equal(merge([[a], [b]]).length, 2);
});

test('비즈노 하루 상한을 넘으면 부르지 않고 금융위원회 결과로 계속한다', async () => {
  stubFetch({ 'apis.data.go.kr': () => ({ body: fscBody([fscRow()]) }), 'bizno.net': () => ({ body: biznoBody([]) }) });
  const env = Object.assign({}, baseEnv, { BIZNO_DAILY_SAFE_LIMIT: '1' });
  await call({ q: '없는이름 하나' }, env);
  assert.equal(calls.filter((u) => u.hostname === 'bizno.net').length, 1);
  calls.length = 0;
  const r = await call({ q: '없는이름 둘' }, env);
  assert.equal(calls.filter((u) => u.hostname === 'bizno.net').length, 0);
  assert.equal(r.status, 200);
  assert.equal(r.body.partial, true);
  assert.equal(r.body.providers.bizno, 'daily_limit');
  assert.equal(r.body.companies.length, 1);
});

test('한쪽이 장애면 다른 쪽 결과로, 모두 장애면 502, 설정이 없으면 503', async () => {
  stubFetch({ 'apis.data.go.kr': () => new Error('down'), 'bizno.net': () => ({ body: biznoBody([{ company: '가상상회', bno: '1234567890', bstt: '계속사업자' }]) }) });
  let r = await call({ q: '가상상회' });
  assert.equal(r.status, 200);
  assert.equal(r.body.partial, true);
  assert.equal(r.body.providers.fsc, 'unavailable');
  assert.equal(r.body.companies.length, 1);

  stubFetch({ 'apis.data.go.kr': () => new Error('down'), 'bizno.net': () => ({ status: 500, body: 'x' }) });
  r = await call({ q: '가상상회' });
  assert.equal(r.status, 502);
  assert.equal(r.body.error, 'search_failed');

  r = await call({ q: '가상상회' }, {});
  assert.equal(r.status, 503);
});

test('잘못된 입력과 사용자별 분당 한도', async () => {
  assert.equal((await call({ q: '가' })).status, 400);
  assert.equal((await call({ q: '12345678' })).status, 400);
  stubFetch({ 'apis.data.go.kr': () => ({ body: fscBody([]) }), 'bizno.net': () => ({ body: biznoBody([]) }) });
  let last;
  for (let i = 0; i < 11; i++) {
    last = await new Promise((resolve) => {
      let status = 0;
      handler({ method: 'GET', headers: { 'x-forwarded-for': '10.9.9.9' }, query: { q: '가상테크' + i } },
        { setHeader() {}, status(s) { status = s; return this; }, json() { resolve(status); return this; }, end() { resolve(status); return this; } }, { env: baseEnv, now: () => 1767225600000 });
    });
  }
  assert.equal(last, 429);
});

test('키는 로그에 남기지 않는다', async () => {
  const logs = [];
  const warn = console.warn;
  console.warn = (...a) => logs.push(a.join(' '));
  try {
    stubFetch({ 'apis.data.go.kr': () => ({ status: 403, body: JSON.stringify({ OpenAPI_ServiceResponse: { cmmMsgHeader: { returnReasonCode: '30' } } }) }), 'bizno.net': () => ({ body: JSON.stringify({ resultCode: -1, items: '' }) }) });
    const r = await call({ q: '가상테크' });
    assert.equal(r.status, 502);
    assert.deepEqual(r.body.providers, { fsc: 'auth', bizno: 'auth' });
  } finally { console.warn = warn; }
  assert.ok(logs.length >= 2);
  assert.ok(logs.every((l) => !l.includes(FSC_KEY) && !l.includes(BIZNO_KEY)));
});
