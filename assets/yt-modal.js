// Link static and API-rendered video cards to the same project page.
(function(){
  function ytId(href) {
    try {
      var u = new URL(href, location.href), id = '';
      if (/(^|\.)youtube\.com$/.test(u.hostname)) {
        id = u.searchParams.get('v') || ((/^\/(?:shorts|embed|live)\/([^/?#]+)/.exec(u.pathname) || [])[1] || '');
      } else if (u.hostname === 'youtu.be') id = u.pathname.slice(1);
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
    } catch (e) { return ''; }
  }
  function connect(root){
    root.querySelectorAll('a[href]').forEach(function(a){
      var id=ytId(a.href);
      if(!id)return;
      a.href='work.html?video='+id;
      a.removeAttribute('target');
      a.removeAttribute('rel');
      var hint=a.querySelector('.sr-only');
      if(hint)hint.textContent=' 영상 상세 보기';
    });
  }
  document.querySelectorAll('.h-pfcat-list,ul.x-works').forEach(function(list){
    connect(list);
    new MutationObserver(function(){connect(list);}).observe(list,{childList:true});
  });
})();
