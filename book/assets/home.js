'use strict';
(function () {
// Orthographic projection of a round cap. The radius stays fixed at every angle.
function capDrawing(degrees) {
  const rad = degrees * Math.PI / 180;
  const s = Math.sin(rad), c = Math.cos(rad);
  const r = 80, h = 46, top = -h * s / 2, base = -top, ry = r * c;
  const f = x => Math.round(x * 100) / 100;
  const ring = (radius, cy, more='') => '<ellipse rx="'+radius+'" ry="'+f(radius*c)+'" cy="'+f(cy)+'" '+more+'/>';
  const arc = z => 'M-80 '+f(top + z*s)+'a80 '+f(ry)+' 0 0 0 160 0';
  const body = 'M-80 '+f(top)+'h160V'+f(base)+'a80 '+f(ry)+' 0 0 1 -160 0Z';
  let ribs = '';
  for (let i = 1; i < 44; i++) {
    const phi = Math.PI * i / 44;
    const x = r * Math.cos(phi), y = ry * Math.sin(phi);
    ribs += 'M'+f(x)+' '+f(top+y+3.6*s)+'v'+f((h-13)*s);
  }
  let ticks = '';
  for (let i=0; i<60; i++) {
    const t=i*Math.PI/30, x=Math.cos(t), y=Math.sin(t)*c, a=i%5===0?64:67;
    ticks += 'M'+f(a*x)+' '+f(top+a*y)+'L'+f(69*x)+' '+f(top+69*y);
  }
  return [
    '<g fill="none" stroke="currentColor" stroke-linejoin="round">',
    '<g stroke="#a95732" stroke-width=".8" stroke-dasharray="3 4" opacity=".58">',
    '<circle r="80" cy="'+f(top)+'"/><path d="M0 -109V108"/></g>',
    '<path d="'+body+'" fill="#e3eae1" stroke-width="1.4"/>',
    '<path d="'+ribs+'" stroke-width="1.05" opacity=".86"/>',
    '<path d="'+arc(2.5)+arc(h-8)+arc(h-6)+arc(h-2)+'" stroke-width=".84"/>',
    ring(r,top,'fill="var(--paper)" stroke-width="1.5"'),
    ring(76,top,'stroke-width=".72"'),ring(71,top,'stroke-width=".85"'),
    '<path d="'+ticks+'" stroke-width=".8" opacity=".75"/>',
    '<path d="M-102 '+f(top)+'h204 M0 '+f(top-ry-11)+'v'+f(2*ry+20)+'" stroke="#ab552d" stroke-width=".86" stroke-dasharray="11 3 2 3"/>',
    '<circle r="2.3" cy="'+f(top)+'" fill="#ab552d" stroke="none"/>',
    '<path d="M-80 '+f(top-ry-8)+'V'+f(base+ry+8)+'M80 '+f(top-ry-8)+'V'+f(base+ry+8)+'" opacity=".45" stroke-width=".72" stroke-dasharray="2 4"/>',
    '</g>'
  ].join('');
}

const $ = id => document.getElementById(id);
const english = document.documentElement.lang === 'en';
const language = $('switch');
const alternate = language.getAttribute('href');
const positionKey = 'yz-pleasure-book-location'+(english ? '-en' : '');

// Keep each reader's existing bookmark, even after the default homepage changes.
function resume() {
  const jump=$('resume');
  jump.hidden=true;
  try {
    const last=JSON.parse(localStorage.getItem(positionKey));
    const prefix=english?'/en/book/':'/book/';
    if (!last || typeof last.label!=='string' || typeof last.url!=='string' || !last.url.startsWith(prefix)) return;
    const path=last.url.slice(prefix.length);
    if (!/^(?:0[1-9]\/|1[0-2]\/)?(?:#[a-z0-9_-]+)?$/i.test(path)) return;
    jump.textContent=(english ? 'Continue reading · ' : '继续阅读　') + last.label;
    jump.href=last.url;
    jump.hidden=false;
  } catch(e) { /* Reading also works without access to storage. */ }
}
resume();
addEventListener('pageshow',resume);

const tilt=$('tilt');
function project() {
  const a=tilt.valueAsNumber;
  $('projection').innerHTML=capDrawing(a);
  tilt.setAttribute('aria-valuetext',a+(english?' degrees':' 度'));
  $('angle').value=a+'°';
}
tilt.closest('figcaption').hidden=false;
tilt.addEventListener('input',project);
project();

// Only copy on request. A manual selection also works in browsers that disallow clipboard access.
const copy=$('copy'), contact=document.querySelector('.email'), status=$('copy-status');
let reset;
copy.hidden=false;
copy.addEventListener('click',async () => {
  clearTimeout(reset);
  try {
    await navigator.clipboard.writeText(contact.textContent.trim());
    status.textContent=status.dataset.message;
    copy.classList.add('done');
  } catch(e) {
    const range=document.createRange(), sel=window.getSelection();
    range.selectNodeContents(contact);
    sel.removeAllRanges();
    sel.addRange(range);
    status.textContent=english?'Address selected. Use Copy.':'邮箱已选中，请复制。';
  }
  reset=setTimeout(()=>{copy.classList.remove('done');status.textContent=''},2800);
});

// Without JavaScript, all four experiments, their replies and the links to the book remain readable.
const tabs=document.querySelector('.choices-nav');
const menu=Array.from(tabs.children);
const panels=menu.map(a=>$(a.hash.slice(1)));
const validHomeHash=new Set(['#top','#book','#about','#questions','#contents',...menu.map(a=>a.hash)]);
const threshold=window.matchMedia('(max-width: 780px)');
let selected=0;

tabs.setAttribute('role','tablist');
function turn() {tabs.setAttribute('aria-orientation',threshold.matches?'horizontal':'vertical')}
turn();
if (threshold.addEventListener) threshold.addEventListener('change',turn);
else threshold.addListener(turn);

function choose(i) {
  selected=i;
  for(let j=0;j<menu.length;j++) {
    menu[j].setAttribute('aria-selected',String(i===j));
    menu[j].tabIndex=i===j?0:-1;
    panels[j].hidden=i!==j;
  }
}
// Match the language link to the visible section, including readers who scroll by hand.
const header=document.querySelector('header');
const nav=Array.from(document.querySelectorAll('.primary a'));
const sections=nav.map(a=>$(a.hash.slice(1)));
function keepLanguage() {
  const line=Math.max(0,header.getBoundingClientRect().bottom)+Math.min(120,innerHeight*.17);
  const end=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
  let current=-1;
  if(scrollY>10) {
    sections.forEach((node,j)=>{
      const top=node.getBoundingClientRect().top;
      if(top<=line || (end && j===sections.length-1)) current=j;
    });
  }
  nav.forEach((a,j)=>{
    if (current===j) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
  const section=current>=0?nav[current].hash:'';
  const id=section==='#questions'?menu[selected].hash:section;
  if(language.getAttribute('href')!==alternate+id)language.setAttribute('href',alternate+id);
}
let pending=false;
function queuePosition(){
  if (!pending) {
    pending=true;
    requestAnimationFrame(()=>{pending=false;keepLanguage()});
  }
}
addEventListener('scroll',queuePosition,{passive:true});
addEventListener('resize',queuePosition);
language.addEventListener('pointerdown',keepLanguage);
language.addEventListener('focus',keepLanguage);
language.addEventListener('click',keepLanguage);
function focusPanel(i,keyboard) {
  choose(i);
  if (keyboard) menu[i].focus({preventScroll:true});
  try { history.replaceState(null,'',menu[i].hash) } catch(e) { /* optional fragment */ }
  const y=$('questions').getBoundingClientRect().top;
  const roof=Math.max(0,header.getBoundingClientRect().bottom);
  if (y<roof-4 || y>roof+Math.min(120,innerHeight*.17)) {
    $('questions').scrollIntoView({block:'start'});
  }
  keepLanguage();
}
menu.forEach((link,i)=>{
  const panel=panels[i];
  link.setAttribute('role','tab');
  link.setAttribute('aria-controls',panel.id);
  panel.setAttribute('role','tabpanel');
  panel.setAttribute('aria-labelledby',link.id);
  panel.tabIndex=0;
  link.addEventListener('click',ev=>{
    if (ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey) return;
    ev.preventDefault();
    focusPanel(i,false);
  });
  link.addEventListener('keydown',ev=>{
    let move=i;
    switch (ev.key) {
      case 'ArrowLeft': case 'ArrowUp': move=(i+menu.length-1)%menu.length;break;
      case 'ArrowRight': case 'ArrowDown': move=(i+1)%menu.length;break;
      case 'Home': move=0; break;
      case 'End': move=menu.length-1; break;
      case ' ': break;
      default: return;
    }
    ev.preventDefault();
    focusPanel(move,true);
  });
  const row=panel.querySelector('.choices');
  const choices=Array.from(row.children);
  const replies=choices.map(b=>$(b.getAttribute('aria-controls')));
  replies.forEach(p=>{p.hidden=true});
  row.hidden=false;
  choices.forEach((button,k)=>{
    button.addEventListener('click',()=>{
      const show=replies[k].hidden;
      choices.forEach((b,j)=>{
        b.setAttribute('aria-expanded',String(k===j && show));
        replies[j].hidden=k!==j || !show;
      });
      if (show && replies[k].getBoundingClientRect().bottom > innerHeight-10) {
        const pos=panel.getBoundingClientRect();
        const top=Math.max(0,header.getBoundingClientRect().bottom)+12;
        if (pos.top<top) replies[k].scrollIntoView({block:'nearest'});
        else panel.scrollIntoView({block:'start'});
      }
    });
  });
});
function onAnchor() {
  const i=menu.findIndex(t=>t.hash===location.hash);
  choose(i===-1?selected:i);
  if(i!==-1) $('questions').scrollIntoView({block:'start'});
  keepLanguage();
}
onAnchor();
addEventListener('hashchange',onAnchor);
addEventListener('pageshow',keepLanguage);
if(document.fonts && validHomeHash.has(location.hash)) {
  let touched=false;
  for(const event of ['wheel','touchstart','pointerdown','keydown']) {
    addEventListener(event,()=>{touched=true},{once:true,passive:true});
  }
  document.fonts.ready.then(()=>{
    if(touched)return;
    const h=location.hash;
    const target=menu.some(t=>t.hash===h)?$('questions'):$(h.slice(1));
    if(target)target.scrollIntoView({block:'start'});
    keepLanguage();
  });
}
document.documentElement.classList.add('enhanced');

}());
