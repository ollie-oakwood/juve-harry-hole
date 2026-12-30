(()=>{const q=document.querySelector('#query'),sort=document.querySelector('#sort'),years=document.querySelector('#years'),grid=document.querySelector('#grid'),count=document.querySelector('#count'),more=document.querySelector('#more'),clear=document.querySelector('#clear');const full=document.querySelector('#fulltext');let bodies=null,busy=false;let data=[],year='all',limit=24,filtered=[];const normalize=s=>s.toLocaleLowerCase('ru').replace(/ё/g,'е').normalize('NFC');const fmt=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric',timeZone:'Europe/Moscow'});function card(x){const c=document.createElement('article');c.className='card';const top=document.createElement('div');top.className='card-top';const dt=document.createElement('time');dt.className='card-date';dt.dateTime=x.date;dt.textContent=fmt.format(new Date(x.date));const num=document.createElement('span');num.className='card-index';num.textContent=x.local?'HARRY HOLE':'ИЗ БЛОГА';top.append(dt,num);const h=document.createElement('h3'),a=document.createElement('a');a.textContent=x.title;a.href=x.local?'articles/'+x.id+'.html':x.source;if(!x.local){a.target='_blank';a.rel='noopener noreferrer'}h.append(a);const foot=document.createElement('div');foot.className='card-footer';const link=a.cloneNode(false);link.textContent=x.local?'Читать статью':'Читать оригинал';const mark=document.createElement('span');mark.className='pill';mark.textContent=x.local?'В архиве':'Спортс';foot.append(link,mark);c.append(top,h,foot);return c}function render(reset=true){if(reset)limit=24;const tokens=normalize(q.value.trim()).split(/\s+/).filter(Boolean);filtered=data.filter(x=>(year==='all'||x.date.startsWith(year))&&tokens.every(t=>normalize(x.title).includes(t)||(full.checked&&bodies&&normalize(bodies.get(x.id)||'').includes(t)))).sort((a,b)=>sort.value==='old'?a.date.localeCompare(b.date):b.date.localeCompare(a.date));count.textContent='Найдено: '+filtered.length+' из '+data.length+' публикаций';grid.replaceChildren();if(!filtered.length){const e=document.createElement('p');e.className='empty';e.textContent='По этому запросу ничего не найдено. Попробуйте фамилию или другое слово.';grid.append(e)}else grid.append(...filtered.slice(0,limit).map(card));more.hidden=limit>=filtered.length;clear.hidden=!q.value;years.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.year===year)));}
function button(y,t){const b=document.createElement('button');b.type='button';b.dataset.year=y;b.textContent=t;b.addEventListener('click',()=>{year=y;render()});return b}
fetch('catalog.json').then(x=>{if(!x.ok)throw Error('catalog');return x.json()}).then(x=>{data=x;years.append(button('all','Все годы'),...Array.from(new Set(data.map(x=>x.date.slice(0,4)))).sort().reverse().map(y=>button(y,y)));q.addEventListener('input',()=>render());full.addEventListener('change',()=>{if(!full.checked||bodies){render();return}if(busy)return;busy=true;count.textContent='Загружаем индекс полных текстов…';fetch('fulltext-index.json').then(r=>{if(!r.ok)throw Error('index');return r.json()}).then(arr=>{bodies=new Map(arr.map(v=>[v.id,v.text]));render()}).catch(()=>{full.checked=false;render();count.textContent+=' · Не удалось загрузить индекс текстов.'}).finally(()=>busy=false)});sort.addEventListener('change',()=>render());clear.addEventListener('click',()=>{q.value='';render();q.focus()});more.addEventListener('click',()=>{limit+=24;render(false)});render()}).catch(()=>{count.textContent='Не удалось загрузить каталог. Обновите страницу.'});})();

// A tiny, optional football game on the featured article illustration.
(()=>{
  const svg=document.querySelector('.feature-graphic > svg');
  const ball=svg?.querySelector('g[transform="translate(212 108)"]');
  if(!ball||!svg.viewBox.baseVal.width||typeof svg.createSVGPoint!=='function')return;
  const ns='http://www.w3.org/2000/svg', make=(tag,attrs={})=>{
    const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;
  };
  svg.setAttribute('role','group');svg.setAttribute('aria-label','Футбольное поле: мини-игра');
  const fit=()=>svg.setAttribute('preserveAspectRatio',svg.clientWidth/svg.clientHeight>=460/260?'xMidYMid slice':'xMidYMid meet');
  fit();
  svg.parentElement.style.background='#606E52';
  const flag=svg.parentElement.querySelector('.flag');if(flag)flag.style.pointerEvents='none';
  const nets=make('g',{'pointer-events':'none',stroke:'#c0cca4','stroke-width':'1.4',fill:'none'});
  for(const x of [12,430]){
    nets.append(make('rect',{x,y:104,width:18,height:52,rx:1,fill:'#c0cca4','fill-opacity':'.12'}));
    for(let i=1;i<4;i++)nets.append(make('path',{d:'M'+(x+i*4.5)+' 104V156',opacity:'.45'}));
    for(let i=1;i<6;i++)nets.append(make('path',{d:'M'+x+' '+(104+i*52/6)+'h18',opacity:'.45'}));
  }
  svg.insertBefore(nets,ball);
  ball.prepend(make('circle',{r:50,fill:'transparent',stroke:'none'}));
  ball.style.cursor='grab';ball.style.touchAction='none';ball.style.outlineOffset='4px';
  ball.setAttribute('tabindex','0');ball.setAttribute('role','button');
  ball.setAttribute('aria-label','Мяч. Перетащите в ворота или двигайте стрелками, Enter — удар.');
  const status=document.createElement('span');status.setAttribute('role','status');
  status.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  svg.parentElement.append(status);
  let x=230,y=130,pointer=null,offsetX=0,offsetY=0,celebrating=false;
  const move=(nx,ny)=>{const span=Math.min(260,460*svg.clientHeight/Math.max(1,svg.clientWidth));const pad=Math.min(15,span/2);const ymin=(260-span)/2+pad,ymax=(260+span)/2-pad;x=Math.max(15,Math.min(445,nx));y=Math.max(ymin,Math.min(ymax,ny));ball.setAttribute('transform','translate('+x+' '+y+') scale(.6)')};
  const reset=()=>move(230,130);
  const point=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
  function goal(){
    if(y<104||y>156||(x>44&&x<416))return false;
    celebrating=true;status.textContent='Гол!';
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
    const p=point(e);offsetX=x-p.x;offsetY=y-p.y;pointer=e.pointerId;
    ball.setPointerCapture(pointer);ball.style.cursor='grabbing';e.preventDefault();
  });
  ball.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;const p=point(e);move(p.x+offsetX,p.y+offsetY)});
  ball.addEventListener('pointerup',e=>{if(pointer!==e.pointerId)return;const p=point(e);move(p.x+offsetX,p.y+offsetY);pointer=null;ball.style.cursor='grab';goal()});
  const cancel=e=>{if(pointer===e.pointerId){pointer=null;ball.style.cursor='grab';reset()}};
  ball.addEventListener('pointercancel',cancel);ball.addEventListener('lostpointercapture',cancel);
  ball.addEventListener('keydown',e=>{
    if(celebrating||pointer!==null)return;const step=e.shiftKey?24:12;
    const moves={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
    if(moves[e.key]){e.preventDefault();move(x+moves[e.key][0],y+moves[e.key][1])}
    else if(e.key==='Enter'||e.key===' '){e.preventDefault();goal()}
    else if(e.key==='Escape'){e.preventDefault();reset()}
  });
  reset();
  if(typeof ResizeObserver==='function')new ResizeObserver(()=>{fit();move(x,y)}).observe(svg);
})();
