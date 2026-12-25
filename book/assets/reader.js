(function(){
  'use strict';
  const $ = name => document.querySelector(name);
  const all = name => Array.from(document.querySelectorAll(name));
  const root = document.documentElement;
  const bar = $('#mast');
  const chapter = Number(document.body.dataset.idx);
  const settingsKey = 'yz-reader-v1';
  const locationKey = 'yz-pleasure-book-location';
  const place = document.body.dataset.title;
  const settings = $('#prefs');
  const currentSize = () => Math.round(parseFloat(getComputedStyle($('.prose')).fontSize));
  const set = (key,val) => {try{localStorage.setItem(key,JSON.stringify(val))}catch(e){}};
  const marks = all('.prose h2[id],.prose li[data-key]');
  const paragraphs = all('.prose h1,.prose h2,.prose h3,.prose > p,.prose blockquote,.prose figure,.prose .scrollbox,.prose .nt li,.prose .works li,.prose dt');
  let active, scheduled = false, saveTimer;
  const atTop = (list,offset) => {
    let a = 0, b = list.length;
    while(a<b){
      const mid = Math.floor((a+b)/2);
      if(list[mid].getBoundingClientRect().top < offset) a = mid+1;
      else b = mid;
    }
    return list[a-1];
  };
  function savePosition(){
    if(chapter>12)return;
    let el = atTop(paragraphs,bar.clientHeight+48) || $('#heading');
    if(el.querySelector('[id]') && !el.id)el=el.querySelector('[id]');
    if(!el.id||el.closest('.nt'))return;
    const label = active && active.id!=='notes' ? place.split('　')[0]+' · '+active.textContent.trim() : place;
    const url = location.pathname + (el.id==='heading'?'':'#'+el.id);
    set(locationKey,{label,url});
  }
  function draw(){
    scheduled=false;
    const total=root.scrollHeight-innerHeight;
    const frac=Math.max(0,Math.min(1,scrollY/Math.max(1,total)));
    $('#progress').style.transform='scaleX('+frac+')';
    const last=frac>.999;
    const target=last ? marks[marks.length-1] : atTop(marks,bar.clientHeight+65);
    if(target===active)return;
    active=target;
    document.querySelectorAll('.sectnav a,.letters a').forEach(a=>{
      const on=!!active&&a.hash==='#'+active.id;
      a.classList.toggle('on',on);
      if(on)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
      if(on && a.closest('#right')) {
        const aside=$('#right'), y=a.getBoundingClientRect(), column=aside.getBoundingClientRect();
        if(y.bottom>column.bottom-15 || y.top<column.top+8)aside.scrollTop+=y.top-column.top-72;
      }
    });
  }
  function update(){
    if(!scheduled){scheduled=true;requestAnimationFrame(draw)}
    clearTimeout(saveTimer);
    saveTimer=setTimeout(savePosition,380);
  }
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update,{passive:true});
  addEventListener('pagehide',()=>{clearTimeout(saveTimer);savePosition()});
  addEventListener('pageshow',update);
  draw();
  const highlight=$('#left [aria-current="page"]');
  if(highlight && highlight.getBoundingClientRect().bottom>innerHeight-45)$('#left').scrollTop=highlight.offsetTop-$('#left').clientHeight/2;

  function showValues(){
    const size=currentSize();
    $('#font-size').value=String(size);
    $('#less').disabled=size<=15;
    $('#more').disabled=size>=25;
    all('[data-palette]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.palette===(root.dataset.theme||'paper'))));
  }
  function adjust(size,palette){
    const top=atTop(paragraphs,bar.clientHeight+64)||$('#heading');
    const y=top.getBoundingClientRect().top;
    if(size===0)root.style.removeProperty('--size');else if(size)root.style.setProperty('--size',size+'px');
    if(palette)root.dataset.theme=palette;
    const prefs={palette:root.dataset.theme||'paper'};
    if(root.style.getPropertyValue('--size'))prefs.font=currentSize();
    set(settingsKey,prefs);
    scrollBy(0,top.getBoundingClientRect().top-y);
    showValues();
    draw();
  }
  $('#less').onclick=()=>adjust(Math.max(15,currentSize()-1));
  $('#more').onclick=()=>adjust(Math.min(25,currentSize()+1));
  all('[data-palette]').forEach(b=>b.onclick=()=>adjust(null,b.dataset.palette));
  $('#restore').onclick=()=>adjust(0,'paper');
  function openTool(id){
    const dialog=document.getElementById(id);
    if(!dialog.showModal || dialog.open)return;
    if(dialog===settings)showValues();
    dialog.showModal();
    if(id==='finder'){$('#query').focus();$('#query').select()}
    if(id==='directory'){
      const sel=$('#directory .on');
      const box=$('#directory .ds');
      box.scrollTop=sel?Math.max(0,sel.offsetTop-box.offsetTop-120):0;
    }
  }
  all('button[data-dialog]').forEach(b=>b.onclick=()=>openTool(b.dataset.dialog));
  all('dialog').forEach(d=>{
    d.querySelector('.dismiss').onclick=()=>d.close();
    d.addEventListener('click',ev=>{
      if(ev.target.closest('a')){d.close();return}
      if(ev.target!==d)return;
      const r=d.getBoundingClientRect();
      if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)d.close();
    });
  });
  all('a.zoom').forEach(a=>a.onclick=ev=>{
    if(ev.ctrlKey||ev.metaKey||ev.shiftKey||!$('#picture').showModal)return;
    ev.preventDefault();
    const image=$('#expanded');
    image.classList.remove('large');
    image.alt=a.querySelector('img').alt;
    image.src=a.href;
    $('#picture h2').textContent=a.parentNode.querySelector('.cap').textContent;
    openTool('picture');
    $('.picbody').scrollTo(0,0);
  });
  $('#expanded').onclick=ev=>{
    const img=ev.currentTarget,box=$('.picbody'),x=ev.offsetX/img.clientWidth,y=ev.offsetY/img.clientHeight;
    if(img.classList.toggle('large'))box.scrollTo(x*img.clientWidth-box.clientWidth/2,y*img.clientHeight-box.clientHeight/2);
    else box.scrollTo(0,0);
  };
  const field=$('#query'), count=$('#result-count'), list=$('#findings');
  let request, round=0, timer;
  function make(tag,txt){const t=document.createElement(tag);if(txt)t.textContent=txt;return t}
  function tips(){
    list.replaceChildren();
    count.textContent='也可以从一个问题读起';
    for(const [title,question,url] of [
      ['1.1　吃冰淇淋的时候','我知道自己快乐吗？','/book/01/#s1_1'],
      ['5.5　刻度上的零','同一种冷感，能否有时令人愉快，有时令人不快？','/book/05/#s5_5'],
      ['9.9　我的猜想','好的是水，还是喝起来的那一口？','/book/09/#s9_9'],
      ['12.5　写错了地方的苦','学会了免去它，已经认出它了吗？','/book/12/#s12_5'],
      ['问题索引','按问题查阅全书','/book/questions/']
    ]){
      const a=make('a');a.href=url;a.append(make('b',title),make('span',question));list.append(a);
    }
  }
  function results(rows,q){
    list.replaceChildren();list.scrollTop=0;
    count.textContent=rows.length?'找到 '+rows.length+' 处':'没有找到。请换一个词，或试试节号。';
    let start=0;
    const more=make('button','显示更多');
    more.id='additional';more.type='button';
    function batch(){
      more.remove();
      const end=Math.min(rows.length,start+28);
      for(;start<end;start++){
        const [url,title,line,at]=rows[start];
        const a=make('a'),preview=make('span');
        a.href=url;
        if(at<0)preview.textContent=line.slice(0,78);
        else{
          const from=Math.max(0,at-23), until=at+q.length;
          preview.append((from?'…':'')+line.slice(from,at),make('mark',line.slice(at,until)),line.slice(until,until+41)+(line.length>until+41?'…':''));
        }
        a.append(make('b',title),preview);
        list.append(a);
      }
      if(start<rows.length)list.append(more);
    }
    more.onclick=batch;batch();
  }
  async function search(seq){
    const q=field.value.trim().toLowerCase();
    if(!q){tips();return}
    if(!request){
      count.textContent='正在载入全书索引…';
      request=fetch('/book/assets/search.json').then(r=>{if(!r.ok)throw new Error();return r.json()});
    }
    try{
      const data=await request;
      if(seq!==round)return;
      const matches=[];
      const number=/^\d+\.\d+$/.test(q);
      for(const [title,path,blocks] of data){
        for(const [id,section,line] of blocks){
          const at=line.toLowerCase().indexOf(q);
          if(at<0)continue;
          const label=!section||section===line ? title : title.split('　')[0]+' · '+section;
          const score=(number&&id==='s'+q.replace('.','_'))?-2:(id==='heading'||line===section)?-1:0;
          matches.push([path+'#'+id,label,line,at,score]);
        }
      }
      matches.sort((a,b)=>a[4]-b[4]);
      results(matches,q);
    }catch(e){
      request=null;list.replaceChildren();count.textContent='暂时无法载入全书索引。检查网络后重新输入，或用浏览器查找本页。';
    }
  }
  field.addEventListener('input',()=>{const n=++round;clearTimeout(timer);timer=setTimeout(()=>search(n),90)});
  field.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing&&field.value.trim()){
      const n=++round;clearTimeout(timer);search(n).then(()=>{if(n===round)list.querySelector('a')?.click()});
    }
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!$('dialog[open]')){
      e.preventDefault();openTool('finder');
    }
  });
  tips();
}());
