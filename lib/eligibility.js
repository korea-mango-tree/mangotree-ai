const provinces='서울 부산 대구 인천 광주 대전 울산 세종 경기 강원 충북 충남 전북 전남 경북 경남 제주'.split(' ');
const fields={
 '소프트웨어·AI':/소프트웨어|정보통신|디지털서비스|인공지능|ICT|(?:^|[^A-Z])AI(?![A-Z])|SW기업/i,
 '식품·농축산':/식품|농업|농산|농촌|축산|농가|농협|농공|한우|축협|주류|양조/,
 '광고·콘텐츠':/광고|콘텐츠|디자인|영상|온라인마케팅|미디어/,
 '제조':/제조|공장|생산기업|생산업/, '유통·쇼핑몰':/유통|전자상거래|온라인판매|통신판매|온라인판로|쇼핑몰/,
 '외식·음식점':/음식점|외식|식당|요식/, '관광·숙박':/관광|여행|숙박|호텔/,
 '바이오·의료':/의료|바이오|제약|의약/, '건설':/건설업|건축업/, '수산':/어업|수산|어촌|양식업/
};
function analyze(title,target,support){
 const prefix=title.match(/^\[([^\]]+)\]/)?.[1]||'';
 const regions=provinces.filter(v=>prefix.includes(v));
 const district=title.replace(/^\[[^\]]+\]\s*/,'').match(/^([가-힣]{2,6}(?:시|군|구))\s+(?=20\d\d|소재|관내)/)?.[1]||'';
 const compact=target.replace(/\s/g,'');
 const industry=Object.keys(fields).filter(k=>fields[k].test(compact));
 const size=[...new Set(compact.match(/소상공인|중소기업|중견기업|대기업|소기업|중기업/g)||[])];
 const bounds=[];
 for(const [key,pattern] of [
  ['years',/(?:업력|창업후|창업|설립후|설립)(?:만)?(\d{1,2})년(미만|이내|이하|이상|초과)/g],
  ['staff',/상시(?:근로자|직원|종업원)(?:수)?(\d{1,5})(?:명|인)(미만|이내|이하|이상|초과)/g],
  ['sales',/매출액?(?:이|기준)?([\d.]+)억원?(미만|이내|이하|이상|초과)/g]
 ])for(const m of compact.matchAll(pattern))if(Number.isFinite(+m[1]))bounds.push([key,+m[1],m[2],m[0]]);
 const amount=support.match(/.{0,18}?(?:\d[\d,.]*\s*(?:억|천만|백만|만|천)?\s*원|\d+(?:\.\d+)?\s*%).{0,26}/)?.[0]||'';
 const exception=/제외|예외|우대|단,|다만|또는|이전|예정|중하나|택일|우선|한해|불가|제한|제재/.test(compact);
 return {regions,district,industry,size,bounds,amount,exception};
}
function application(raw){
 try{
  const u=new URL(raw);
  if(u.protocol==='https:'&&!u.username&&!u.password&&/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)&&!/(?:token|crtfcKey|password|apiKey)=/i.test(u.search)&&u.href.length<600)return u.href;
 }catch{}
 return '';
}
module.exports={analyze,application};
