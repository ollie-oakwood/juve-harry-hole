(()=>{const q=document.querySelector('#query'),sort=document.querySelector('#sort'),years=document.querySelector('#years'),grid=document.querySelector('#grid'),count=document.querySelector('#count'),more=document.querySelector('#more'),clear=document.querySelector('#clear');const full=document.querySelector('#fulltext');let bodies=null,busy=false;let data=[],year='all',limit=24,filtered=[];const normalize=s=>s.toLocaleLowerCase('ru').replace(/ё/g,'е').normalize('NFC');const fmt=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric',timeZone:'Europe/Moscow'});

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
const SAVED_ONLY=new URL(location.href).searchParams.get('saved')==='1';
const ITALY=document.body.dataset.collection==='italy';
const collectionPage=ITALY?'italy.html':'index.html';
const TOPIC_PARAM=new URL(location.href).searchParams.get('topic');
const italyTopics=new Set(['cities','clubs','symbols']);
let topicData=null,topic='all',topicSelect=null;
const topicAllowed=(key)=>SAVED_ONLY||(ITALY?italyTopics.has(key):!italyTopics.has(key));
function addTopicFilter(){
 if(!topicData)return;
 const counts=new Map();
 for(const x of data){if(SAVED_ONLY&&!saved.has(String(x.id)))continue;for(const k of topicData.articles[x.id]?.topics||[]){if(topicAllowed(k))counts.set(k,(counts.get(k)||0)+1)}}
 const row=document.createElement('div');row.className='hh-topic-filter';
 const label=document.createElement('label');label.htmlFor='hh-topic-select';label.textContent='Темы';
 topicSelect=document.createElement('select');topicSelect.id='hh-topic-select';
 const all=document.createElement('option');all.value='all';all.textContent='Все темы';topicSelect.append(all);
 for(const [key,name] of Object.entries(topicData.topics)){
  if(!counts.has(key))continue;
  const opt=document.createElement('option');opt.value=key;opt.textContent=name+' ('+counts.get(key)+')';topicSelect.append(opt);
 }
 if(TOPIC_PARAM&&counts.has(TOPIC_PARAM))topic=TOPIC_PARAM;
 topicSelect.value=topic;
 topicSelect.addEventListener('change',()=>{topic=topicSelect.value;const u=new URL(location.href);if(topic==='all')u.searchParams.delete('topic');else u.searchParams.set('topic',topic);try{history.replaceState(null,'',u)}catch{}render()});
 row.append(label,topicSelect);years.after(row);
}

const fetchJSON=path=>fetch(path).then(r=>{if(!r.ok)throw Error(path);return r.json()});
const loadCatalog=()=>SAVED_ONLY?Promise.all([fetchJSON('catalog.json'),fetchJSON('italy-catalog.json')]).then(parts=>parts.flat()):fetchJSON(ITALY?'italy-catalog.json':'catalog.json');
const loadBodyIndex=()=>SAVED_ONLY?Promise.all([fetchJSON('fulltext-index.json'),fetchJSON('italy-fulltext-index.json')]).then(parts=>parts.flat()):fetchJSON(ITALY?'italy-fulltext-index.json':'fulltext-index.json');
const savedNav=makeSavedNav('index.html?saved=1#archive');
if(SAVED_ONLY){document.body.classList.add('hh-saved-view');if(savedNav)savedNav.setAttribute('aria-current','page')}
const sectionHead=document.querySelector('#archive .section-head')||document.querySelector('.section-head');
if(SAVED_ONLY&&sectionHead){
 const heading=sectionHead.querySelector('h2');if(heading)heading.textContent='Отложено';
 const subtitle=sectionHead.querySelector('p');if(subtitle){subtitle.replaceChildren(document.createTextNode('Сохранено в этом браузере · '));const all=document.createElement('a');all.href=collectionPage+'#archive';all.className='hh-saved-back';all.textContent='Весь архив';subtitle.append(all)}
}
function onSavedChange(){refreshSaved();if(SAVED_ONLY&&data.length)render()}
window.addEventListener('pageshow',onSavedChange);
window.addEventListener('storage',e=>{if(e.key===SAVED_KEY||e.key===null)onSavedChange()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)onSavedChange()});
updateSavedControls();

const OPENED_KEY='hh-opened-articles-v1';
function loadOpened(){try{const a=JSON.parse(localStorage.getItem(OPENED_KEY)||'[]');return new Set(Array.isArray(a)?a.map(String):[])}catch{return new Set()}}
let opened=loadOpened();
function syncOpened(){opened=loadOpened();document.querySelectorAll('[data-hh-opened-id]').forEach(e=>{e.hidden=!opened.has(e.dataset.hhOpenedId)})}
function markOpened(id){id=String(id);if(!/^\d+$/.test(id))return;for(const old of loadOpened())opened.add(old);opened.add(id);try{localStorage.setItem(OPENED_KEY,JSON.stringify([...opened]))}catch{}document.querySelectorAll('[data-hh-opened-id]').forEach(e=>{if(e.dataset.hhOpenedId===id)e.hidden=false})}
function makeOpened(id){const e=document.createElement('span');e.className='hh-opened';e.dataset.hhOpenedId=String(id);e.textContent='✓ Открыто';e.hidden=!opened.has(String(id));return e}
function bindOpened(a,id){a.addEventListener('click',()=>markOpened(id));a.addEventListener('auxclick',e=>{if(e.button===1)markOpened(id)})}
window.addEventListener('pageshow',syncOpened);window.addEventListener('storage',e=>{if(e.key===OPENED_KEY)syncOpened()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncOpened()});
const featuredLinks=document.querySelectorAll('.feature-body h2 a,.feature-body .read');
const featureId=featuredLinks[0]?.href.match(/\/(\d+)\.html(?:[?#]|$)/)?.[1];
if(featureId){featuredLinks.forEach(a=>bindOpened(a,featureId));const date=document.querySelector('.feature-body .metadata');if(date)date.append(makeOpened(featureId));const read=document.querySelector('.feature-body .read');if(read){const row=document.createElement('div');row.className='hh-feature-actions';read.replaceWith(row);row.append(read,makeSavedButton(featureId,'feature',()=>{if(SAVED_ONLY)render()}))}}
function card(x){const c=document.createElement('article');c.className='card';const top=document.createElement('div');top.className='card-top';const dt=document.createElement('time');dt.className='card-date';dt.dateTime=x.date;dt.textContent=fmt.format(new Date(x.date));const num=document.createElement('span');num.className='card-index';num.textContent=x.local?(x.authors?.length>1?'СОАВТОРСТВО':'HARRY HOLE'):'ИЗ БЛОГА';top.append(dt,num);const h=document.createElement('h3'),a=document.createElement('a');a.textContent=x.title;a.href=x.local?'articles/'+x.id+'.html':x.source;if(!x.local){a.target='_blank';a.rel='noopener noreferrer'}h.append(a);const foot=document.createElement('div');foot.className='card-footer';const link=a.cloneNode(false);link.textContent=x.local?'Читать статью':'Читать оригинал';const mark=document.createElement('span');mark.className='pill';mark.textContent=SAVED_ONLY&&x.collection==='italy'?'Маленькая Италия':x.local?'В архиве':'Спортс';const labels=document.createElement('span');labels.className='hh-card-labels';labels.append(makeOpened(x.id),mark);const actions=document.createElement('span');actions.className='hh-card-actions';actions.append(link,makeSavedButton(x.id,'card',()=>{if(SAVED_ONLY)render(false)}));foot.append(actions,labels);bindOpened(a,x.id);bindOpened(link,x.id);c.append(top,h,foot);return c}
let hoveredYear=null;
const hoverYears=window.matchMedia('(hover: hover) and (pointer: fine)');
function moveYearIndicator(){
 const selected=(hoverYears.matches&&hoveredYear)||years.querySelector('button[aria-pressed="true"]');if(!selected)return;
 years.classList.add('hh-year-slider');
 years.style.setProperty('--hh-year-x',selected.offsetLeft+'px');
 years.style.setProperty('--hh-year-y',selected.offsetTop+'px');
 years.style.setProperty('--hh-year-w',selected.offsetWidth+'px');
 years.style.setProperty('--hh-year-h',selected.offsetHeight+'px');
 if(!years.classList.contains('hh-years-ready'))requestAnimationFrame(()=>years.classList.add('hh-years-ready'));
}
years.addEventListener('pointerover',e=>{
 if(e.pointerType!=='mouse'||!hoverYears.matches)return;
 const b=e.target.closest('button[data-year]');
 if(b&&years.contains(b)&&b!==hoveredYear){hoveredYear=b;moveYearIndicator();}
});
const restoreYearIndicator=()=>{hoveredYear=null;moveYearIndicator();};
years.addEventListener('pointerleave',restoreYearIndicator);
years.addEventListener('pointercancel',restoreYearIndicator);
years.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))restoreYearIndicator();});
hoverYears.addEventListener('change',restoreYearIndicator);
window.addEventListener('resize',moveYearIndicator,{passive:true});
if(typeof ResizeObserver==='function')new ResizeObserver(moveYearIndicator).observe(years);
function render(reset=true){if(reset)limit=24;const tokens=normalize(q.value.trim()).split(/\s+/).filter(Boolean);filtered=data.filter(x=>(!SAVED_ONLY||saved.has(String(x.id)))&&(year==='all'||x.date.startsWith(year))&&(topic==='all'||topicData?.articles[x.id]?.topics.includes(topic))&&tokens.every(t=>normalize(x.title).includes(t)||(full.checked&&bodies&&normalize(bodies.get(x.id)||'').includes(t)))).sort((a,b)=>sort.value==='old'?a.date.localeCompare(b.date):b.date.localeCompare(a.date));count.textContent=SAVED_ONLY?'Отложено: '+filtered.length+' из '+data.filter(x=>saved.has(String(x.id))).length+' сохранённых':'Найдено: '+filtered.length+' из '+data.length+' публикаций';grid.replaceChildren();if(!filtered.length){const e=document.createElement('p');e.className='empty';e.textContent=SAVED_ONLY&&!data.some(x=>saved.has(String(x.id)))?'Пока нет отложенных статей. Нажмите «Отложить» в архиве или внутри статьи.':'По этому запросу ничего не найдено. Попробуйте другую тему, год или слово.';grid.append(e)}else grid.append(...filtered.slice(0,limit).map(card));more.hidden=limit>=filtered.length;clear.hidden=!q.value;years.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.year===year)));moveYearIndicator();}
function button(y,t){const b=document.createElement('button');b.type='button';b.dataset.year=y;b.textContent=t;b.addEventListener('click',()=>{year=y;render()});return b}
Promise.all([loadCatalog(),fetchJSON('topics.json').catch(()=>null)]).then(([x,topics])=>{topicData=topics;data=x;addTopicFilter();const end=document.querySelector('.end-note');if(end&&end.textContent.includes('Архив пополняется:'))end.textContent='Архив пополняется: '+data.filter(x=>x.local).length+' авторских текстов из '+data.length+' публикаций уже перенесены. Остальные пока доступны по ссылкам на оригиналы.';years.append(button('all','Все годы'),...Array.from(new Set(data.map(x=>x.date.slice(0,4)))).sort().reverse().map(y=>button(y,y)));q.addEventListener('input',()=>render());full.addEventListener('change',()=>{if(!full.checked||bodies){render();return}if(busy)return;busy=true;count.textContent='Загружаем индекс полных текстов…';loadBodyIndex().then(arr=>{bodies=new Map(arr.map(v=>[v.id,v.text]));render()}).catch(()=>{full.checked=false;render();count.textContent+=' · Не удалось загрузить индекс текстов.'}).finally(()=>busy=false)});sort.addEventListener('change',()=>render());clear.addEventListener('click',()=>{q.value='';render();q.focus()});more.addEventListener('click',()=>{limit+=24;render(false)});render()}).catch(()=>{count.textContent='Не удалось загрузить каталог. Обновите страницу.'});})();


// A tiny, optional football game on the featured article illustration.
(()=>{
  if(document.body.classList.contains('hh-saved-view'))return;const svg=document.querySelector('.feature-graphic > svg');
  const ball=svg?.querySelector('g[transform="translate(212 108)"]');
  if(!ball||!svg.viewBox.baseVal.width||typeof svg.createSVGPoint!=='function')return;
  const ns='http://www.w3.org/2000/svg', make=(tag,attrs={})=>{
    const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;
  };
  svg.setAttribute('role','group');svg.setAttribute('aria-label','Футбольное поле: мини-игра');
  const fit=()=>svg.setAttribute('preserveAspectRatio',svg.clientWidth/svg.clientHeight>=460/260?'xMidYMid slice':'xMidYMid meet');
  fit();
  svg.parentElement.style.background='#606E52';
  const flag=svg.parentElement.querySelector('.flag'),featureBody=svg.parentElement.parentElement.querySelector('.feature-body');
  if(flag&&featureBody)featureBody.prepend(flag);
  const nets=make('g',{'pointer-events':'none',stroke:'#c0cca4','stroke-width':'1.4',fill:'none'});
  for(const x of [12,430]){
    nets.append(make('rect',{x,y:104,width:18,height:52,rx:1,fill:'#c0cca4','fill-opacity':'.12'}));
    for(let i=1;i<4;i++)nets.append(make('path',{d:'M'+(x+i*4.5)+' 104V156',opacity:'.45'}));
    for(let i=1;i<6;i++)nets.append(make('path',{d:'M'+x+' '+(104+i*52/6)+'h18',opacity:'.45'}));
  }
  svg.insertBefore(nets,ball);  // Classic black-and-white pentagon pattern, drawn in the existing ball's coordinate system.
  ball.replaceChildren(
    make('circle',{r:50,fill:'transparent',stroke:'none'}),
    make('circle',{r:25,fill:'#474747',stroke:'none'}),
    ...[
      'M-10 -21 L-1 -18 L-1 -9 L-9 -3 L-18 -6 L-19 -13 Z',
      'M10 -21 L1 -18 L1 -9 L9 -3 L18 -6 L19 -13 Z',
      'M-19 -4 L-10 -1 L-7 9 L-12 15 L-19 14 L-23 5 Z',
      'M19 -4 L10 -1 L7 9 L12 15 L19 14 L23 5 Z',
      'M-6 10 H6 L10 16 L5.5 23 H-5.5 L-10 16 Z'
    ].map(d=>make('path',{d,fill:'#f9f7f4',stroke:'none'}))
  );
  ball.classList.add('hh-football');
  ball.style.cursor='grab';ball.style.touchAction='none';ball.style.outline='none';
  ball.append(make('circle',{r:30,fill:'none',stroke:'none',class:'hh-ball-focus','pointer-events':'none'}));
  const focusStyle=document.createElement('style');focusStyle.textContent='.feature-graphic,.feature-graphic>svg,.hh-football,.hh-football *{-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}.hh-football{outline:none!important}.hh-football:focus-visible:not(.hh-pointer-active) .hh-ball-focus{stroke:#C0CCA4;stroke-width:2.4}';document.head.append(focusStyle);
  ball.setAttribute('tabindex','0');ball.setAttribute('role','button');
  ball.setAttribute('aria-label','Мяч. Толкните щелчком или быстрым движением. Стрелки и Enter — управление с клавиатуры.');
  const status=document.createElement('span');status.setAttribute('role','status');
  status.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  svg.parentElement.append(status);
  let x=230,y=130,spin=0,vx=0,vy=0,raf=0,lastTick=0,pointer=null,offsetX=0,offsetY=0,celebrating=false;
  let startPoint=null,samples=[],dragged=false,aim=[1,0];
  const bounds=()=>{const span=Math.min(260,460*svg.clientHeight/Math.max(1,svg.clientWidth)),pad=Math.min(15,span/2);return {left:15,right:445,top:(260-span)/2+pad,bottom:(260+span)/2-pad}};
  const draw=()=>ball.setAttribute('transform','translate('+x+' '+y+') rotate('+spin+') scale(.6)');
  const move=(nx,ny)=>{const b=bounds(),xx=Math.max(b.left,Math.min(b.right,nx)),yy=Math.max(b.top,Math.min(b.bottom,ny)),dx=xx-x,dy=yy-y;spin=(spin+Math.hypot(dx,dy)*Math.sign(Math.abs(dx)>=Math.abs(dy)?dx:dy)*180/(Math.PI*15))%360;x=xx;y=yy;draw()};
  const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0;vx=0;vy=0;lastTick=0};
  const reset=()=>{stop();x=230;y=130;spin=0;draw()};
  const point=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
  function beginRoll(dx,dy){
    stop();const speed=Math.hypot(dx,dy);if(speed<12)return;
    const k=Math.min(1,650/speed);vx=dx*k;vy=dy*k;lastTick=performance.now();raf=requestAnimationFrame(tick);
  }
  function tick(now){
    raf=0;if(celebrating||pointer!==null)return;
    const dt=Math.min(.05,Math.max(0,(now-lastTick)/1000));lastTick=now;const b=bounds();
    const nx=x+vx*dt,ny=y+vy*dt;
    move(nx,ny);
    if(goal())return;
    if(nx<b.left||nx>b.right)vx*=-.65;
    if(ny<b.top||ny>b.bottom)vy*=-.65;
    const friction=Math.exp(-1.42*dt);vx*=friction;vy*=friction;
    if(Math.hypot(vx,vy)>12)raf=requestAnimationFrame(tick);else stop();
  }
  function record(p){
    const t=performance.now(),last=samples[samples.length-1];
    if(last&&Math.hypot(p.x-last.x,p.y-last.y)<.6)return;
    samples.push({x:p.x,y:p.y,t});
    while(samples.length>18)samples.shift();
  }
  function goal(){
    if(y<104||y>156||(x>44&&x<416))return false;
    stop();celebrating=true;status.textContent='Гол!';
    const layer=make('g',{'pointer-events':'none','aria-hidden':'true'});svg.append(layer);
    const label=make('text',{x:230,y:130,'text-anchor':'middle','dominant-baseline':'middle',fill:'#fff','font-size':30,'font-weight':800,'paint-order':'stroke',stroke:'#474747','stroke-width':3});label.textContent='ГОЛ!';
    const pieces=[],colors=['#fff','#e4c875','#c0cca4','#91a56e','#474747'];
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      for(let i=0;i<48;i++){const a=i*2.39996,s=45+Math.random()*115;
        const el=make('rect',{width:4+Math.random()*4,height:3+Math.random()*3,rx:1,fill:colors[i%colors.length]});layer.append(el);pieces.push({el,vx:Math.cos(a)*s,vy:Math.sin(a)*s-35,rot:Math.random()*360});
      }
      const start=performance.now();
      const frame=now=>{const t=Math.min(1,(now-start)/820);for(const p of pieces){p.el.setAttribute('transform','translate('+(230+p.vx*t)+' '+(130+p.vy*t+48*t*t)+') rotate('+(p.rot+280*t)+')');p.el.setAttribute('opacity',String(1-t*t))}if(t<1)requestAnimationFrame(frame)};
      requestAnimationFrame(frame);
    }
    layer.append(label);
    setTimeout(()=>{layer.remove();reset();celebrating=false;status.textContent='Мяч снова в центре поля.'},1050);
    return true;
  }
  ball.addEventListener('pointerdown',e=>{
    if(celebrating||pointer!==null||e.button!==0)return;
    ball.classList.add('hh-pointer-active');
    stop();const p=point(e);offsetX=x-p.x;offsetY=y-p.y;pointer=e.pointerId;
    startPoint={x:p.x,y:p.y};samples=[];dragged=false;record(p);
    ball.setPointerCapture(pointer);ball.style.cursor='grabbing';e.preventDefault();
  });
  ball.addEventListener('pointermove',e=>{
    if(pointer!==e.pointerId)return;const p=point(e);
    if(Math.hypot(p.x-startPoint.x,p.y-startPoint.y)>5)dragged=true;
    if(dragged)move(p.x+offsetX,p.y+offsetY);record(p);
  });
  ball.addEventListener('pointerup',e=>{
    if(pointer!==e.pointerId)return;const p=point(e);
    if(Math.hypot(p.x-startPoint.x,p.y-startPoint.y)>5)dragged=true;
    if(dragged)move(p.x+offsetX,p.y+offsetY);
    record(p);pointer=null;ball.style.cursor='grab';
    if(goal())return;
    if(!dragged){
      let dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
      if(d<5){dx=x<230?-1:1;dy=0;d=1}
      beginRoll(330*dx/d,330*dy/d);return;
    }
    const last=samples[samples.length-1],recent=samples.slice(0,-1).reverse();
    const distance=a=>Math.hypot(last.x-a.x,last.y-a.y);
    const prev=recent.find(a=>last.t-a.t<=180&&distance(a)>=7)||recent.find(a=>distance(a)>=.6)||startPoint;
    let dx=last.x-prev.x,dy=last.y-prev.y,d=Math.hypot(dx,dy);
    if(d<.6){dx=p.x-startPoint.x;dy=p.y-startPoint.y;d=Math.hypot(dx,dy)}
    if(d<.6){dx=1;dy=0;d=1}
    const dt=Math.max(.016,(last.t-(prev.t??last.t-150))/1000);
    const speed=Math.max(210,Math.min(650,d/dt));
    beginRoll(speed*dx/d,speed*dy/d);
  });
  const cancel=e=>{if(pointer===e.pointerId){pointer=null;ball.style.cursor='grab';stop()}};
  ball.addEventListener('pointercancel',cancel);ball.addEventListener('lostpointercapture',cancel);
  ball.addEventListener('blur',()=>ball.classList.remove('hh-pointer-active'));
  ball.addEventListener('keydown',e=>{
    ball.classList.remove('hh-pointer-active');
    if(celebrating||pointer!==null)return;const step=e.shiftKey?24:12;
    const moves={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
    if(moves[e.key]){e.preventDefault();stop();aim=[moves[e.key][0]/step,moves[e.key][1]/step];move(x+moves[e.key][0],y+moves[e.key][1])}
    else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!goal())beginRoll(330*aim[0],330*aim[1])}
    else if(e.key==='Escape'){e.preventDefault();reset()}
  });
  reset();
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{fit();move(x,y)}).observe(svg);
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


