// 쇼츠·릴스 목록 API (Vercel Serverless Function)
// GET /api/board-shorts
// 망고트리 영상 게시판(bo_table=video)의 「릴스ㆍ쇼츠」 분류 목록을 서버에서 읽어,
// 포트폴리오 API(portfolio.php)와 같은 모양의 JSON으로 돌려준다. 포트폴리오 「쇼츠 · 릴스」 탭(assets/portfolio-pages.js)이 쓴다.
// 브라우저에서 게시판 HTML을 바로 읽으면 다른 출처라 막히므로 같은 출처(/api)에서 대신 읽는다.

const LIST = 'https://mangotree.co.kr/bbs/board.php?bo_table=video&sca=' + encodeURIComponent('릴스ㆍ쇼츠');
const MAX_PAGES = 10;
const YT_ID = /^[A-Za-z0-9_-]{11}$/;

function text(s) {
  return String(s || '').replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

// 게시판 목록 HTML → [{youtubeId, title, date, wrId}]
function parse(html) {
  const out = [];
  const parts = String(html).split(/<div class="gallery-item">/).slice(1);
  for (const p of parts) {
    const id = (/youtube\.com\/embed\/([A-Za-z0-9_-]{11})/.exec(p) || [])[1];
    if (!id || !YT_ID.test(id)) continue;
    const subj = (/<div class="list_subject">([\s\S]*?)<\/div>/.exec(p) || [])[1];
    const title = text(subj).replace(/^\[[^\]]*\]\s*/, '');
    const wrId = (/[?&;]wr_id=(\d+)/.exec(p) || [])[1] || '';
    const date = ((/(\d{4})\.(\d{2})\.(\d{2})/.exec(p)) || []).slice(1).join('-');
    if (title) out.push({ youtubeId: id, title, date, wrId });
  }
  return out;
}

async function page(n) {
  const r = await fetch(LIST + '&page=' + n, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; mangotree-ai-portfolio)' },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error('upstream_' + r.status);
  return parse(await r.text());
}

async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ status: 'error', message: 'method_not_allowed' });
  const seen = new Set(), items = [];
  try {
    for (let n = 1; n <= MAX_PAGES; n++) {
      const rows = await page(n);
      const fresh = rows.filter(r => !seen.has(r.youtubeId));
      if (!fresh.length) break; // 마지막 쪽을 넘기면 같은 목록이 다시 오거나 비어 있다
      for (const r of fresh) {
        seen.add(r.youtubeId);
        items.push({
          cat: 'shorts', catName: '쇼츠·릴스', title: r.title,
          thumb: 'https://i.ytimg.com/vi_webp/' + r.youtubeId + '/oar2.webp', // 게시판과 같은 세로 썸네일
          thumbFallback: 'https://i.ytimg.com/vi/' + r.youtubeId + '/hqdefault.jpg',
          link: 'https://www.youtube.com/shorts/' + r.youtubeId,
          post: r.wrId ? 'https://mangotree.co.kr/bbs/board.php?bo_table=video&wr_id=' + r.wrId : '',
          date: r.date, youtubeId: r.youtubeId, vertical: true,
        });
      }
    }
  } catch (e) {
    if (!items.length) return res.status(502).json({ status: 'error', message: 'upstream_failed' });
  }
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
  return res.status(200).json({ status: 'success', data: { count: items.length, items } });
}

module.exports = handler;
module.exports.parse = parse;
