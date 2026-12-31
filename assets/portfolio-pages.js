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
// 공개 쇼핑몰 제작 사례(9010) 목록. API에 같은 상품이 추가되면 한 번만 표시한다.
const shopRows=[["1788760304", "https://mangotree.co.kr/data/item/1788760304/thumb-7YJ7LC97Jis7ZG465Oc_main_600x1422.jpg", "[S122]평창올푸드 쇼핑몰 제작"],
["1788760104", "https://mangotree.co.kr/data/item/1788760104/thumb-KakaoTalk_20260903_084748142_01_600x2553.jpg", "[S121]고양축산농협 쇼핑몰 제작"],
["1785370406", "https://mangotree.co.kr/data/item/1785370406/thumb-00_4YSG4YWm4YSL4YW14Yar_4YSL4YWp4YSD4YWm4Ya84YSJ4YW14Yao4YSD4YWh4Ya84YSH4YWp4Yao4YSJ4YWh_600x2765.jpg", "[S120](주)오뎅식당F&B 쇼핑몰 제작"],
["1782458699", "https://mangotree.co.kr/data/item/1782458699/thumb-64uk66GA7JuQ_600x2040.jpg", "[S118](주)다례원 쇼핑몰 제작"],
["1749695480", "https://mangotree.co.kr/data/item/1749695480/thumb-main_600x1550.jpg", "[S117]모산에프에스 쇼핑몰 제작"],
["1749694946", "https://mangotree.co.kr/data/item/1749694946/thumb-main_600x1778.jpg", "[S116]라이팅플러스 쇼핑몰 제작"],
["1749694761", "https://mangotree.co.kr/data/item/1749694761/thumb-screencapturecomfybreathkr2026081414_13_57_600x792.png", "[S115]590컴퍼니 쇼핑몰 제작"],
["1738028334", "https://mangotree.co.kr/data/item/1738028334/thumb-7IK87ISx64ut6rCI67mE_7Ie87ZWR66qw7KCc7J6R_600x1489.jpg", "[S114]삼성닭갈비 쇼핑몰 제작"],
["1723523441", "https://mangotree.co.kr/data/item/1723523441/thumb-6rG06rCV7ZWc7KGw66466OM_600x1875.jpg", "[S113]건강한조미료 쇼핑몰 제작"],
["1718872649", "https://mangotree.co.kr/data/item/1718872649/thumb-64aN7ZiR7ZWY64KY66Gc_6rOg7JaR7ZaJ7KO87ZWc7Jqw7KCQ_600x2199.jpg", "[S112]농협 하나로마트 쇼핑몰 제작"],
["1718859669", "https://mangotree.co.kr/data/item/1718859669/thumb-pc_main_600x1527.jpg", "[S111]레옹마켓 쇼핑몰 제작"],
["1717544997", "https://mangotree.co.kr/data/item/1717544997/thumb-64Sk7LiE6507IS87Yq4_66mU7J24_600x1486.jpg", "[S110]  네츄럴센트 쇼핑몰 제작"],
["1717544533", "https://mangotree.co.kr/data/item/1717544533/thumb-7YG066aw7ZSM65287Iqk7Yux_600x2205.jpg", "[S109]  클린플라스틱 쇼핑몰 제작"],
["1697175635", "https://mangotree.co.kr/data/item/1697175635/thumb-66qo64KY7Jqp7YJ67O17IKs_600x2341.jpg", "[S108]용평 김치 쇼핑몰 제작"],
["1697175430", "https://mangotree.co.kr/data/item/1697175430/thumb-7JWg6rKs_7Ie87ZWR66qw_600x1792.jpg", "[S107]애견 쇼핑몰 제작"],
["1697174967", "https://mangotree.co.kr/data/item/1697174967/thumb-7Zqh7ISx66qw_600x1778.jpg", "[S106]횡성몰 제작"],
["1697174702", "https://mangotree.co.kr/data/item/1697174702/thumb-65ah6rCI67mE_7ZmI7Y6Y7J207KeA_600x2366.jpg", "[S105]떡갈비 쇼핑몰 제작"],
["1696304671", "https://mangotree.co.kr/data/item/1696304671/thumb-67aI7YyM64Sk_66mU7J24_600x1897.jpg", "[S104]피자 쇼핑몰 제작"],
["1696304623", "https://mangotree.co.kr/data/item/1696304623/thumb-656o7Iqk7ZG465Oc_7Ie87ZWR66qw7Iuc7JWI_600x1440.jpg", "[S103]양고기 쇼핑몰 제작"],
["1696304567", "https://mangotree.co.kr/data/item/1696304567/thumb-66eI7J2065GQ_7Ie87ZWR66qw7Iuc7JWI_600x2155.jpg", "[S102]종합 쇼핑몰 제작"],
["1696304484", "https://mangotree.co.kr/data/item/1696304484/thumb-01_main_600x2459.jpg", "[S101]종합쇼핑몰 제작"],
["1684206533", "https://mangotree.co.kr/data/item/1684206533/thumb-7LC46riw66aE_7Ie87ZWR66qw_600x1263.jpg", "[S100]참기름 쇼핑몰 제작"],
["1682918308", "https://mangotree.co.kr/data/item/1682918308/thumb-01_main_600x1563.jpg", "[S099]아트 갤러리 쇼핑몰 제작"],
["1682917631", "https://mangotree.co.kr/data/item/1682917631/thumb-64uk64KY66qw_600x1844.jpg", "[S098]종합 쇼핑몰 제작"],
["1678498786", "https://mangotree.co.kr/data/item/1678498786/thumb-main_visual1_600x1680.jpg", "[S097]닭갈비 쇼핑몰 제작"],
["1675244869", "https://mangotree.co.kr/data/item/1675244869/thumb-main_visual4_600x1534.jpg", "[S096]애견용품 쇼핑몰 제작"],
["1675155294", "https://mangotree.co.kr/data/item/1675155294/thumb-66mU7J207KaI_600x2470.jpg", "[S095]바이러스 진단키트 쇼핑몰 제작"],
["1675150179", "https://mangotree.co.kr/data/item/1675150179/thumb-7IOk65iQ64KY65Oc66as_66mU7J24_600x1778.jpg", "[S094]와인 쇼핑몰 제작"],
["1670317956", "https://mangotree.co.kr/data/item/1670317956/thumb-6647Yq47ZSM66CJ7Iqk_7Iuc7JWI_600x1625.jpg", "[S093]한우 쇼핑몰 제작"],
["1670317905", "https://mangotree.co.kr/data/item/1670317905/thumb-7ZWZ6rOh66as64ut6rCI67mE_600x1945.jpg", "[S092]닭갈비 쇼핑몰 제작"],
["1667831168", "https://mangotree.co.kr/data/item/1667831168/thumb-7JWE7J207IaM65287J207ZSE_66mU7J24_600x1739.jpg", "[S091]기능성 베개 쇼핑몰 제작"],
["1667526965", "https://mangotree.co.kr/data/item/1667526965/thumb-01_main_01_600x1454.jpg", "[S090]농산물 선물하기 쇼핑몰 제작"],
["1663215371", "https://mangotree.co.kr/data/item/1663215371/thumb-shop_main_600x2677.jpg", "[S087]렌탈 쇼핑몰 제작"],
["1661941263", "https://mangotree.co.kr/data/item/1661941263/thumb-i_mo1nw5_600x1989.jpg", "[S086]천연비누 쇼핑몰 제작 + 촬영"],
["1660268427", "https://mangotree.co.kr/data/item/1660268427/thumb-6rG06rCV7KaZ7Ie87ZWR66qw7KCc7J6R_600x1719.jpg", "[S085]건강즙 쇼핑몰 제작 + 촬영"],
["1655076154", "https://mangotree.co.kr/data/item/1655076154/thumb-7YJ7LC97IKw65Ok7Iud7ZKI_66mU7J24_600x1875.jpg", "[S084]국수 쇼핑몰 제작"],
["1646973561", "https://mangotree.co.kr/data/item/1646973561/thumb-7Zmp7Yag7KeR_66mU7J247Iuc7JWI_7J206647KeA02_600x1875.jpg", "[S083]닭갈비 쇼핑몰 제작"],
["1645260528", "https://mangotree.co.kr/data/item/1645260528/thumb-6rCV7JuQ7Ji17Yux_main_600x2870.jpg", "[S082]현미경 쇼핑몰 제작"],
["1637661306", "https://mangotree.co.kr/data/item/1637661306/thumb-6rCA7Iuc67KE7Iuc_7Ie87ZWR66qw7KCc7J6R_600x1875.jpg", "[S074]사과 쇼핑몰 제작"],
["1634814878", "https://mangotree.co.kr/data/item/1634814878/thumb-7JOw64u0_66mU7J24_600x1297.jpg", "[S072]농산물 매거진 쇼핑몰 제작"],
["1631157341", "https://mangotree.co.kr/data/item/1631157341/thumb-7ZSE65287J2067mX7Jej7ZmI_600x1474.jpg", "[S071]누룽지 쇼핑몰 제작"],
["1631157146", "https://mangotree.co.kr/data/item/1631157146/thumb-7LaY7LKc66q77J6K7Ja064ut6rCI67mE_600x1585.jpg", "[S070]닭갈비 쇼핑몰 제작"],
["1631149388", "https://mangotree.co.kr/data/item/1631149388/thumb-6rmA7JaR7Z2s65Ok6riw66aE_66mU7J241_600x1515.jpg", "[S069]들기름 쇼핑몰 제작"],
["1621850092", "https://mangotree.co.kr/data/item/1621850092/thumb-7IiY7JuQ7LaV7IKw64aN7ZiR_600x2168.jpg", "[S062]수원축산농협 한우 쇼핑몰 제작"],
["1618927823", "https://mangotree.co.kr/data/item/1618927823/thumb-7LCp7ZWc64KZ7KeA_66mU7J24_600x1510.jpg", "[S061]착한낙지 쇼핑몰 제작"],
["1618927547", "https://mangotree.co.kr/data/item/1618927547/thumb-Screenshot20210420at23.05.40_600x1891.jpg", "[S060]악세사리 쇼핑몰 제작"],
["1618535262", "https://mangotree.co.kr/data/item/1618535262/thumb-66mU7J2415_600x1688.jpg", "[S059]쌀 잡곡류 쇼핑몰 제작"],
["1618272630", "https://mangotree.co.kr/data/item/1618272630/thumb-7Ie87ZWR66qw66mU7J241_2_600x1605.jpg", "[S057]가위 쇼핑몰 제작"],
["1617672609", "https://mangotree.co.kr/data/item/1617672609/thumb-66mU7J241_600x1813.jpg", "[S056]닭갈비 쇼핑몰 제작"],
["1612772925", "https://mangotree.co.kr/data/item/1612772925/thumb-7Y6Y7J247Yq47Ie87ZWR66qw_600x1294.jpg", "[S055]페인트 쇼핑몰 제작"],
["1612510908", "https://mangotree.co.kr/data/item/1612510908/thumb-7JaR7KeA7Iig6rO26rCE_600x1755.jpg", "[S054]전통주 쇼핑몰 제작"],
["1611646328", "https://mangotree.co.kr/data/item/1611646328/thumb-66mU7J247Iuc7JWI_1_600x1409.jpg", "[S053]춘천 닭갈비 쇼핑몰 제작"],
["1610697980", "https://mangotree.co.kr/data/item/1610697980/thumb-7J287KCQ7Jik66mU7J24_1_600x1484.jpg", "[S052]춘천 닭갈비 쇼핑몰 제작"],
["1608955986", "https://mangotree.co.kr/data/item/1608955986/thumb-7JWE65287Jio_7Iuc7JWI7IiY7KCV67O4_600x1613.jpg", "[S051]농수산물 쇼핑몰 제작"],
["1608792737", "https://mangotree.co.kr/data/item/1608792737/thumb-64uk7Jq066Gc65Oc2_600x1611.jpg", "[S050]닭갈비 쇼핑몰 제작"],
["1608179240", "https://mangotree.co.kr/data/item/1608179240/thumb-66mU7J247Iuc7JWI_600x1294.jpg", "[S049]닭갈비 쇼핑몰 제작"],
["1608178429", "https://mangotree.co.kr/data/item/1608178429/thumb-7KO87JyI7Iqk7Iuc7JWI_600x1234.jpg", "[S048]떡, 한과 쇼핑몰 제작"],
["1607065845", "https://mangotree.co.kr/data/item/1607065845/thumb-main_600x1446.jpg", "[S047]건강식품 쇼핑몰 제작"],
["1605927562", "https://mangotree.co.kr/data/item/1605927562/thumb-7ZmU642V7ZS87J6Q_600x1453.jpg", "[S046]피자 쇼핑몰 제작"],
["1605924534", "https://mangotree.co.kr/data/item/1605924534/thumb-6riI67O07Iud7ZKI_600x1422.jpg", "[S045]춘천닭갈비 쇼핑몰 제작"],
["1605923848", "https://mangotree.co.kr/data/item/1605923848/thumb-6rCA7Jio64iE66as_600x1375.jpg", "[S044]춘천닭갈비 쇼핑몰 제작"],
["1605921929", "https://mangotree.co.kr/data/item/1605921929/thumb-7JiI7J2Amain_600x1391.jpg", "[S043]악세사리 쇼핑몰 제작"],
["1605921643", "https://mangotree.co.kr/data/item/1605921643/thumb-201117_main_600x1600.jpg", "[S042]악세사리 쇼핑몰 제작"],
["1604379357", "https://mangotree.co.kr/data/item/1604379357/thumb-7ZS87ZS87JWE66qo66W02_600x1863.jpg", "[S041]악세사리 쇼핑몰 제작"],
["1604378957", "https://mangotree.co.kr/data/item/1604378957/thumb-main1_600x1909.jpg", "[S040]악세사리 쇼핑몰 제작"],
["1604378833", "https://mangotree.co.kr/data/item/1604378833/thumb-main_600x1466.jpg", "[S039]악세사리 쇼핑몰 제작"],
["1603257473", "https://mangotree.co.kr/data/item/1603257473/thumb-main7Iuc7JWI_4_600x1733.jpg", "[S037]샐러드 쇼핑몰 제작"],
["1603250558", "https://mangotree.co.kr/data/item/1603250558/thumb-main_600x1375.jpg", "[S036]제주도 쇼핑몰 제작"],
["1599552188", "https://mangotree.co.kr/data/item/1599552188/thumb-main3_1_600x1656.jpg", "[S035]춘천닭갈비 쇼핑몰 제작"],
["1599550944", "https://mangotree.co.kr/data/item/1599550944/thumb-main_600x1266.jpg", "[S034]식품 쇼핑몰 제작"],
["1599107845", "https://mangotree.co.kr/data/item/1599107845/thumb-Screenshot20200903at13.40.04_600x1766.jpg", "[S032]렌탈 쇼핑몰 제작"],
["1594668322", "https://mangotree.co.kr/data/item/1594668322/thumb-main_01_600x1194.jpg", "[S024]건강식품 쇼핑몰 제작"],
["1594667567", "https://mangotree.co.kr/data/item/1594667567/thumb-7YGw7KeR7ZWc7Jqw_66mU7J242_600x1733.jpg", "[S023]춘천맛집 큰집한우 쇼핑몰 제작"],
["1594667459", "https://mangotree.co.kr/data/item/1594667459/thumb-7Iqs7Yw_600x2453.jpg", "[S022]핸드폰 판매 쇼핑몰 제작"],
["1591919921", "https://mangotree.co.kr/data/item/1591919921/thumb-66eb7J2E7YyM64qU7IOB7KCQ_600x2124.jpg", "[S021]푸드 쇼핑몰제작"],
["1591250216", "https://mangotree.co.kr/data/item/1591250216/thumb-7ISk7JWF7J6Q7Jew64aN7JuQ_600x2182.jpg", "[S020] 전통차 쇼핑몰제작 + 제품촬영"],
["1591250194", "https://mangotree.co.kr/data/item/1591250194/thumb-Screenshot20200519at19.21.40_600x1676.jpg", "[S019]공구 장비쇼핑몰 + 상세페이지 제작"],
["1591250182", "https://mangotree.co.kr/data/item/1591250182/thumb-Screenshot20200414at22.34.22_600x1498.jpg", "[S018]기능성 깔창 쇼핑몰"],
["1591248448", "https://mangotree.co.kr/data/item/1591248448/thumb-t014_600x1964.jpg", "[S037]망고 인테리어 쇼핑몰"],
["1591246744", "https://mangotree.co.kr/data/item/1591246744/thumb-t005_600x1498.jpg", "[S027]망고 샐러드 쇼핑몰"],
["1591246337", "https://mangotree.co.kr/data/item/1591246337/thumb-t001_600x1428.jpg", "[S022]코지 하우스 쇼핑몰"],
["1586592165", "https://mangotree.co.kr/data/item/1586592165/thumb-7KSR7JWZ7ZG465Oc_600x1874.jpg", "[S017]춘천 닭갈비 쇼핑몰 제작"],
["1582989744", "https://mangotree.co.kr/data/item/1582989744/thumb-Screenshot_20200205_at_08.58.571_600x1721.jpg", "[S016]샐러드 쇼핑몰"],
["1582989558", "https://mangotree.co.kr/data/item/1582989558/thumb-7JWg66qo7Y6r_Screenshot_20191218_at_00.23.50_600x2472.jpg", "[S015]애견쇼핑몰"],
["1582989365", "https://mangotree.co.kr/data/item/1582989365/thumb-7Yis7JWM7YWN_600x1550.jpg", "[S014]핸드폰 케이스 쇼핑몰"],
["1582984694", "https://mangotree.co.kr/data/item/1582984694/thumb-7Iqk7YGs66aw7IO32_600x1475.jpg", "[S013]김치 쇼핑몰"],
["1582984501", "https://mangotree.co.kr/data/item/1582984501/thumb-7Iqk7YGs66aw7IO31_600x2384.jpg", "[S012]뱃지 홀더 쇼핑몰"],
["1582984397", "https://mangotree.co.kr/data/item/1582984397/thumb-7Ie87ZWR66qw66mU7J247Lqh7LOQ_600x1056.jpg", "[S012]김치 쇼핑몰"]];
const shopIds=new Set(shopRows.map(row=>row[0]));
function homeKind(title,url,id){
  const name=title.replace(/\s+/g,'');
  if(!shopIds.has(id)&&!/협회|솔루션|쇼핑몰|숙박예약플랫폼/.test(name)&&
     /펜션|팬션|숙박|풀빌라|스테이|글램핑|캠핑장|카라반|호텔|리조트|게스트하우스|민박|모텔|료칸|여관|춘천공간서정|pension|resort|guesthouse|poolvilla/i.test(name))return 'stay';
  return shopIds.has(id)||/쇼핑몰|온라인마켓|가치몰|양양몰|포유마켓|함께장터|주얼리몰|경기행복샵|나너가게|온통하남(?! 홍보)/.test(title)||/emall\.com|gstore\.or\.kr/.test(url)?'shop':'corporate';
}
function buildCard(it){
  // homepage_link(실제 고객사 홈페이지·쇼핑몰 주소)는 카드에 data-site-url 로 두고, 크게 보기 모달 안의 「사이트 방문」 버튼으로 연다.
  const cat=String(it.cat||''),catName=String(it.catName||''),title=String(it.title||''),site=siteUrl(it.homepage_link),link=safeUrl(it.link)||site,thumb=safeUrl(it.thumb),video=!!it.youtubeId;
  if(!cat||!title||!thumb)return null;
  // 영상은 세로(쇼츠)·가로 비율대로 보여 준다(벽돌형 배치). 모달도 data-vertical 로 비율을 맞춘다.
  const vert=video&&it.vertical===true;
  const li=el('li','x-work pf-card'+(video?' pf-video '+(vert?'pf-v':'pf-h'):''));li.dataset.cat=cat;if(site)li.dataset.siteUrl=site;
  const fig=el('figure'),a=el(link?'a':'span','x-wlink');
  // 망고트리 게시물은 작업물 상세 페이지(work.html)로, 영상·외부 주소는 새 창으로
  const detail=window.mtDetailUrl?window.mtDetailUrl(link):'';
  if(link)a.dataset.post=link;
  if(detail)a.href=detail;else if(link){a.href=link;a.target='_blank';a.rel='noopener noreferrer';}
  // 상세페이지는 긴 썸네일(400×800, tools/make_tall_thumbs.py)이 있으면 그것을 쓴다. 없거나 못 불러오면 API 썸네일.
  const iid=(/[?&]it_id=(\d+)/.exec(String(it.link||''))||[])[1],tall=cat==='detail'&&iid&&window.MT_TALL&&window.MT_TALL[iid];
  if(cat==='home')li.dataset.homeKind=homeKind(title,site,iid);
  if(video)a.dataset.vertical=vert?'1':'0';
  const img=el('img');img.alt='';img.width=video?(vert?360:640):400;img.height=video?640:(tall?800:541);if(video&&!vert)img.height=360;img.loading='lazy';img.decoding='async';
  if(tall){img.src='assets/portfolio/tall/'+iid+'.webp';img.addEventListener('error',()=>{img.height=541;img.src=thumb;},{once:true});}else img.src=thumb;
  a.append(img);
  if(video){const p=el('span','video-play');p.setAttribute('aria-hidden','true');a.append(p);}
  const name=el('span','x-wname',title);
  const sr=' — '+catName+' 작업물'+(video?(link?', 영상 재생':''):', 상세 보기');
  name.append(el('span','sr-only',sr));a.append(name);
  const cap=el('figcaption');cap.append(el('span','x-wcat',cat==='home'?(li.dataset.homeKind==='shop'?'쇼핑몰':li.dataset.homeKind==='stay'?'펜션·숙박':'기업홈페이지'):catName));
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
    const known=new Set(items.map(it=>new URLSearchParams(String(it.link).split('?')[1]).get('it_id')));
    for(const [id,thumb,title] of shopRows){
      if(!known.has(id))items.push({cat:'home',catName:'쇼핑몰',title,thumb,link:'https://mangotree.co.kr/shop/item.php?it_id='+id});
    }
    try{sessionStorage.setItem('mt_pf_api',JSON.stringify(json));}catch(e){}
    const cards=items.map(buildCard).filter(Boolean);
    if(!cards.length)throw new Error('빈 응답');
    // API에 AI 영상(영상 게시판 AI영상 분류)이 있으면 그것만 쓰고, 없을 때만 HTML의 영상 카드를 남겨 API 카드 4개마다 1개씩 섞는다(AI 영상 탭이 비지 않게).
    const apiHasVideo=cards.some(c=>c.dataset.cat==='video');
    const videos=apiHasVideo?[]:[...list.querySelectorAll('.pf-video')],mixed=[];
    cards.forEach((c,i)=>{mixed.push(c);if(i%4===3&&videos.length)mixed.push(videos.shift());});
    mixed.push(...videos);
    list.replaceChildren(...mixed);
    return true;
  }catch(e){
    console.warn('[portfolio] API 로드 실패, 정적 카드 사용:',e&&e.name==='AbortError'?'타임아웃':e);
    return false;
  }finally{clearTimeout(timer);list.removeAttribute('aria-busy');}
}

// 반환값: 카드 목록을 다시 읽어 렌더하는 refresh 함수(API 카드로 교체된 뒤 호출).
function initGallery(){
let cards=[...document.querySelectorAll('.pf-card')];
const tabs=[...document.querySelectorAll('.pf-tab')],nav=document.querySelector('[data-pf-pages]');if(!tabs.length||!nav)return ()=>{};
const count=document.querySelector('[data-pf-count]'),empty=document.querySelector('[data-pf-empty]'),works=document.getElementById('works');const initialTab=location.hash==='#promo'?'video':location.hash==='#shorts'?'reels':location.hash.slice(1);let category=tabs.some(t=>t.dataset.f===initialTab)?initialTab:'all',page=1;const size=24;
const homeTypes=document.getElementById('home-types');
const homeTab=document.querySelector('[aria-controls="home-types"]');
const homeKeys=new Set(['home','shop','corporate','stay']);
const videoTypes=document.getElementById('video-types');
const videoTab=document.querySelector('[aria-controls="video-types"]');
const videoKeys=new Set(['video','reels','product','promo','lodging']);
function render(focus){
  const inHome=homeKeys.has(category);
  homeTypes.hidden=!inHome;
  homeTab.setAttribute('aria-expanded',String(inHome));
  for(const c of cards)if(c.dataset.cat==='home'&&!c.dataset.homeKind)c.dataset.homeKind=homeKind(c.textContent,'','');
  const inVideo=videoKeys.has(category);
  if(videoTypes)videoTypes.hidden=!inVideo;
  if(videoTab)videoTab.setAttribute('aria-expanded',String(inVideo));
  const filtered=cards.filter(c=>category==='all'||c.dataset.homeKind===category||(category==='video'?videoKeys.has(c.dataset.cat)||c.classList.contains('pf-video'):c.dataset.cat===category)),pages=Math.max(1,Math.ceil(filtered.length/size));page=Math.max(1,Math.min(page,pages));cards.forEach(c=>c.hidden=true);filtered.slice((page-1)*size,page*size).forEach(c=>c.hidden=false);tabs.forEach(t=>{const on=t===homeTab?inHome:t===videoTab?inVideo:t.dataset.f===category;t.classList.toggle('on',on);t.setAttribute('aria-pressed',String(on));});const qa=document.querySelector('[data-pf-quote]');if(qa){const sv={detail:'detail',shoot:'shoot',home:'home',corporate:'home',shop:'home',stay:'home',print:'print'}[category];qa.href='quote.html'+(sv?'?service='+sv:'');}count.textContent=filtered.length+'개 작업 · '+page+' / '+pages+' 페이지';empty.hidden=filtered.length>0;nav.replaceChildren();
function add(label,n,disabled,current){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;b.dataset.page=n;b.setAttribute('aria-label',/^\d+$/.test(label)?label+'페이지':label+' 페이지');if(current)b.setAttribute('aria-current','page');nav.append(b);}
add('이전',page-1,page===1,false);/* 페이지가 많으면 1·마지막과 현재 앞뒤 2쪽만 보이고 사이는 … 로 줄인다 */const show=new Set([1,pages]);for(let i=page-2;i<=page+2;i++)if(i>=1&&i<=pages)show.add(i);let prev=0;[...show].sort((x,y)=>x-y).forEach(i=>{if(i-prev>1){const g=document.createElement('span');g.className='pf-gap';g.textContent='…';g.setAttribute('aria-hidden','true');nav.append(g);}add(String(i),i,false,i===page);prev=i;});add('다음',page+1,page===pages,false);
if(focus){works.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});const heading=document.getElementById('xGal');heading.tabIndex=-1;heading.focus({preventScroll:true});}}
tabs.forEach(t=>t.addEventListener('click',()=>{category=t.dataset.f;page=1;history.replaceState(null,'',category==='all'?location.pathname:('#'+category));render(false);}));nav.addEventListener('click',e=>{const b=e.target.closest('button[data-page]');if(b){page=Number(b.dataset.page);render(true);}});document.querySelectorAll('[data-f-reset]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();category='all';page=1;render(true);}));render(false);if(category!=='all'){
  const tab=homeKeys.has(category)?homeTab:videoKeys.has(category)?videoTab:tabs.find(t=>t.dataset.f===category);
  const rail=tab?.closest('.x-tabs');
  if(rail)rail.scrollLeft+=tab.getBoundingClientRect().left-rail.getBoundingClientRect().left-(rail.clientWidth-tab.offsetWidth)/2;
  works.scrollIntoView({block:'start',behavior:'instant'});
}
return ()=>{cards=[...document.querySelectorAll('.pf-card')];page=1;render(false);};
}

// 퍼즐(masonry) 배치: 카드마다 실제 높이에 맞춰 grid-row-end:span N 을 준다(행 단위 2px, CSS .is-masonry).
// ResizeObserver 로 이미지 로드·창 크기·탭 전환(숨김 해제) 때마다 다시 계산. 가로 순서는 그대로라 페이지 순서 유지.
const masonryApi=window.mtMasonry?window.mtMasonry(list,'.x-work'):{relayout(){}};
const masonry=()=>masonryApi.relayout();

// 정적 카드로 먼저 탭·페이지를 띄워 두고(로딩 중 61개 전부 노출 방지),
// API 카드로 교체되면 같은 상태(탭·해시)로 다시 렌더한다. 실패 시 정적 카드 유지.
const refresh=initGallery();
loadFromApi().then(replaced=>{if(replaced){refresh();masonry();}});

// 작업물 상세 페이지 연결: 정적 카드(HTML)의 망고트리 게시물 링크도 work.html 로 바꾼다(API 카드는 buildCard 에서 처리).
(()=>{if(!list||!window.mtDetailUrl)return;const fix=()=>list.querySelectorAll('.pf-card:not(.pf-video) a.x-wlink[target]').forEach(a=>{const d=window.mtDetailUrl(a.href);if(!d)return;a.dataset.post=a.href;a.href=d;a.removeAttribute('target');a.removeAttribute('rel');const sr=a.querySelector('.sr-only');if(sr)sr.textContent=sr.textContent.replace(/,? ?망고트리 작업 페이지에서 보기 \(새 창\)/,', 상세 보기');});
fix();new MutationObserver(fix).observe(list,{childList:true});})();
// 제품 촬영(제품촬영 분야, data-cat="shoot") 카드만 상세 페이지 대신 크게 보기 모달로 연다(assets/work-modal.js).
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
