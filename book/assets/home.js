(function() {
  const html = document.documentElement;
  const jump = document.getElementById('resume');
  const setLink = () => {
    try {
      const saved = JSON.parse(localStorage.getItem('yz-pleasure-book-location'));
      if (!saved || !/^\/book\/(?:0[1-9]\/|1[0-2]\/)?(?:#[a-z0-9_-]+)?$/.test(saved.url)) return;
      jump.href = saved.url;
      jump.textContent = (html.lang === 'en' ? 'Continue reading · ' : '继续阅读　') + saved.label;
      jump.hidden = false;
    } catch (e) {}
  };
  document.getElementById('switch').addEventListener('click', () => {
    html.lang = html.lang === 'en' ? 'zh-CN' : 'en';
    try { sessionStorage.setItem('yz-locale', html.lang); } catch(e) {}
    setLink();
  });
  window.addEventListener('pageshow', setLink);
  setLink();
}());
