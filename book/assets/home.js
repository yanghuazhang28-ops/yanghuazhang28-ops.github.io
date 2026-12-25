(function(){
  'use strict';
  const en = document.documentElement.lang==='en';
  const jump = document.getElementById('resume');
  const switcher = document.getElementById('switch');
  const prefix = en ? '/en' : '';
  const bookmark = 'yz-pleasure-book-location' + (en ? '-en' : '');
  function setLink(){
    if(!jump) return;
    try {
      const saved = JSON.parse(localStorage.getItem(bookmark));
      if (!saved || typeof saved.url!=='string' || typeof saved.label!=='string' || !saved.url.startsWith(prefix+'/book/') ||
          !/^\/book\/(?:0[1-9]\/|1[0-2]\/)?(?:#[a-z0-9_-]+)?$/.test(saved.url.slice(prefix.length))) return;
      jump.href = saved.url;
      jump.textContent = (en ? 'Continue reading · ' : '继续阅读　') + saved.label;
      jump.hidden = false;
    }catch(e){}
  }
  function section(){
    const h = ['#contents','#questions','#about'].includes(location.hash) ? location.hash : '';
    switcher.href = (en ? '/' : '/en/') + h;
  }
  addEventListener('hashchange',section);
  addEventListener('pageshow',setLink);
  setLink();section();
}());
