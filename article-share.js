/* Share the article's canonical URL; no tracking or external service. */
(() => {
  'use strict';
  const main=document.querySelector('.article-wrap');
  const canonical=document.querySelector('link[rel="canonical"]');
  const heading=main?.querySelector('h1');
  if(!main||!canonical||!heading||main.querySelector('.hh-share'))return;
  const url=canonical.href;
  const articleId=url.match(/\/(\d+)\.html(?:[?#]|$)/)?.[1];
  if(articleId){try{const key='hh-opened-articles-v1',raw=JSON.parse(localStorage.getItem(key)||'[]'),opened=new Set(Array.isArray(raw)?raw.map(String):[]);opened.add(articleId);localStorage.setItem(key,JSON.stringify([...opened]))}catch{}}
  
// A personal reading list stored on this device only.
const SAVED_KEY='hh-saved-articles-v1';
function readSaved(){try{const raw=JSON.parse(localStorage.getItem(SAVED_KEY)||'[]');return new Set(Array.isArray(raw)?raw.map(String).filter(id=>/^\d+$/.test(id)):[])}catch{return null}}
let saved=readSaved()||new Set();
function refreshSaved(){const current=readSaved();if(current)saved=current;updateSavedControls()}
function updateSavedControls(){
 document.querySelectorAll('button[data-hh-saved-id]').forEach(b=>{
  const on=saved.has(b.dataset.hhSavedId);
  b.setAttribute('aria-pressed',String(on));
  b.title=on?'Убрать из отложенных':'Отложить для чтения';
  b.querySelector('.hh-save-text').textContent=on?'Отложено':'Отложить';
 });
 const link=document.querySelector('.hh-saved-nav');
 if(link){link.title=saved.size?'Отложено: '+saved.size:'Отложенные статьи';link.setAttribute('aria-label','Отложено: '+saved.size)}
}
function makeSavedNav(href){
 const nav=document.querySelector('.masthead .links');if(!nav)return null;
 const link=document.createElement('a');link.className='hh-saved-nav';link.href=href;link.textContent='Отложено';nav.insertBefore(link,nav.querySelector('.tg'));return link;
}
function makeSavedButton(id,kind,after){
 id=String(id);const b=document.createElement('button');b.type='button';b.className='hh-save-button hh-save-'+kind;b.dataset.hhSavedId=id;
 if(kind!=='card'){const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.setAttribute('width','16');icon.setAttribute('height','16');const path=document.createElementNS(icon.namespaceURI,'path');path.setAttribute('d','M6 4h12v16l-6-4-6 4z');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.65');path.setAttribute('stroke-linejoin','round');path.setAttribute('fill','none');icon.append(path);b.append(icon)}
 const t=document.createElement('span');t.className='hh-save-text';b.append(t);
 const apply=()=>{const on=saved.has(id);b.setAttribute('aria-pressed',String(on));b.title=on?'Убрать из отложенных':'Отложить для чтения';t.textContent=on?'Отложено':'Отложить'};
 apply();
 b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const current=readSaved();if(current)saved=current;
  if(saved.has(id))saved.delete(id);else saved.add(id);
  try{localStorage.setItem(SAVED_KEY,JSON.stringify([...saved]))}catch{}
  updateSavedControls();apply();if(after)after();
 });
 return b;
}

  const collectionNav=document.querySelector('.masthead .links');
  if(collectionNav){
    const original=collectionNav.querySelector('a[href$="#archive"]');
    if(original){
      original.textContent='Ювентус';original.href='../index.html';original.classList.add('hh-collection-tab');
      const italy=document.createElement('a');italy.href='../italy.html';italy.className='hh-collection-tab';italy.textContent='Маленькая Италия';
      original.after(italy);
      (document.body.dataset.collection==='italy'?italy:original).setAttribute('aria-current','location');
    }
  }
  makeSavedNav('../index.html?saved=1#archive');updateSavedControls();
  window.addEventListener('pageshow',refreshSaved);window.addEventListener('storage',e=>{if(e.key===SAVED_KEY||e.key===null)refreshSaved()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshSaved()});
  const title=heading.textContent.trim();
  const style=document.createElement('style');style.textContent='.hh-share{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 16px}.hh-share-button{display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:7px 12px;border:1px solid #d3d0cb;border-radius:8px;background:linear-gradient(180deg,#f9f7f4,#e9e6e2);color:#474747;font:650 13px/1.3 system-ui,sans-serif;cursor:pointer;box-shadow:2px 3px 6px #47423a16}.hh-share-button:hover,.hh-share-button:active,.hh-share-button:focus-visible{background:#606e52;color:white;border-color:#606e52}.hh-share-note{color:#606e52;font-size:12px}.hh-share input{flex:1;min-width:0;max-width:100%;font-size:13px;border:1px solid #d3d0cb;border-radius:6px;padding:6px;color:#474747;background:#f9f7f4}.hh-share [hidden]{display:none}';document.head.append(style);
  function makeBar(withSaved=false){
  const bar=document.createElement('div');bar.className='hh-share';
  const button=document.createElement('button');button.type='button';button.className='hh-share-button';
  button.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M5 13v7h14v-7"/></svg><span>Поделиться</span>';
  const note=document.createElement('span');note.className='hh-share-note';note.setAttribute('role','status');note.setAttribute('aria-live','polite');
  const input=document.createElement('input');input.type='url';input.readOnly=true;input.value=url;input.hidden=true;input.setAttribute('aria-label','Ссылка на статью');
  let timer;
  function show(msg){note.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>{note.textContent=''},2600)}
  async function copy(){
    try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(url);input.hidden=true;show('Ссылка скопирована');return}
    catch{input.hidden=false;input.focus();input.select();show('Скопируйте ссылку')}
  }
  button.addEventListener('click',async()=>{
    if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title,url});return}catch(e){if(e.name==='AbortError')return}}
    await copy()
  });
  bar.append(button);if(withSaved&&articleId)bar.append(makeSavedButton(articleId,'article'));bar.append(note,input);return bar;
  }
  heading.insertAdjacentElement('afterend',makeBar(true));
  const body=main.querySelector('.article-body');
  if(body){const bottom=makeBar();bottom.style.margin='16px 0';body.insertAdjacentElement('afterend',bottom)}
})();

/* Discreet page navigation, matching the archive's chalk and sage palette. */
(()=> {
 if(document.querySelector('.hh-scroll-nav'))return;
 const nav=document.createElement('nav');nav.className='hh-scroll-nav';nav.setAttribute('aria-label','Прокрутка страницы');
 for(const [which,label] of [['up','Наверх'],['down','Вниз']]){
  const btn=document.createElement('button');btn.type='button';btn.className='hh-scroll-'+which;btn.setAttribute('aria-label',label);btn.title=label;
  btn.addEventListener('click',()=>window.scrollTo({top:which==='up'?0:document.documentElement.scrollHeight,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  nav.append(btn);
 }
 document.body.append(nav);
})();



/* Compact editorial and text-similarity recommendations; all links are local. */
(() => {
 const main=document.querySelector('.article-wrap'),body=main?.querySelector('.article-body');
 const id=document.querySelector('link[rel="canonical"]')?.href.match(/\/(\d+)\.html(?:[?#]|$)/)?.[1];
 if(!main||!body||!id)return;
 fetch('../topics.json').then(r=>{if(!r.ok)throw Error('topics');return r.json()}).then(db=>{
  const current=db.articles[id];if(!current)return;
  const italy=current.collection==='italy', allowed=new Set(['cities','clubs','symbols']);
  const topics=current.topics.filter(k=>italy===allowed.has(k));
  const tagRow=document.createElement('div');tagRow.className='hh-article-topics';
  tagRow.setAttribute('aria-label','Темы статьи');
  for(const key of topics){
    const link=document.createElement('a');link.textContent=db.topics[key];link.href='../'+(italy?'italy.html':'index.html')+'?topic='+encodeURIComponent(key)+'#archive';tagRow.append(link);
  }
  const section=document.createElement('section');section.className='hh-related';section.setAttribute('aria-labelledby','hh-related-title');
  const h=document.createElement('h2');h.id='hh-related-title';h.textContent='Похожие статьи';
  const grid=document.createElement('div');grid.className='hh-related-grid';
  const format=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric',timeZone:'Europe/Moscow'});
  for(const key of current.related){
    const rec=db.articles[key];if(!rec||key===id)continue;
    const link=document.createElement('a');link.className='hh-related-card';link.href=key+'.html';
    const meta=document.createElement('span');meta.className='hh-related-meta';
    const dt=document.createElement('time');dt.dateTime=rec.date;dt.textContent=format.format(new Date(rec.date+'T12:00:00+03:00'));
    meta.append(dt);
    if(rec.collection!==current.collection){const badge=document.createElement('span');badge.className='hh-related-collection';badge.textContent=rec.collection==='italy'?'Маленькая Италия':'Ювентус';meta.append(badge)}
    const title=document.createElement('span');title.className='hh-related-title';title.textContent=rec.title;
    link.append(meta,title);grid.append(link);
  }
  if(tagRow.children.length) section.append(tagRow);
  if(grid.children.length)section.append(h,grid);
  if(section.children.length)main.append(section);
 }).catch(()=>{});
})();
