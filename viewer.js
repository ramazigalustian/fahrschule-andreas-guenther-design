'use strict';
const el=id=>document.getElementById(id);
const small=matchMedia('(max-width: 760px)');
let mode=small.matches?'m':'d', chosen=false, key='', index=0, seq=0;
const screenBox=el('screen'),stage=el('stage'),menu=el('menu');
const title=i=>tour.names[i];
const pct=(x,w)=>(100*x/w)+'%';
const pad=n=>String(n).padStart(2,'0');
function pngs(id,mode,preload=false) {
 const view=tour[mode][id],w=mode==='m'?390:1366;
 return view.parts.map((h,n)=>{
  const img=new Image();
  img.width=w;img.height=h;img.alt='';
  img.loading=preload||n===0?'eager':'lazy';
  img.decoding='async';
  img.src='views/'+mode+'-'+id+'-'+n+'.webp';
  return img;
 });
}
function go(id){
 if(location.hash==='#'+id)render();
 else location.hash=id;
}
function step(n){
 go(tour.pages[(index+n+tour.pages.length)%tour.pages.length]);
}
function zoom(scene,w,box,label){
 const [x,y,a,b]=box;
 const outer=el('zoom'),crop=el('crop'),inner=document.createElement('div');
 outer.style.width='min(92vw,900px,'+ (76*a/b)+'dvh)';
 crop.style.aspectRatio=a+' / '+b;
 Object.assign(inner.style,{width:pct(w,a),left:pct(-x,a),top:pct(-y,b)});
 inner.append(...pngs(key,mode,true));
 crop.replaceChildren(inner);
 outer.setAttribute('aria-label',label);
 outer.showModal();
}
function jump(y){
 const sheet=el('sheet'), dest=screenBox.scrollHeight>screenBox.clientHeight+1?screenBox:stage;
 const ratio=sheet.clientWidth/(mode==='m'?390:1366);
 dest.scrollTo({top:y?dest.scrollTop+sheet.getBoundingClientRect().top-dest.getBoundingClientRect().top+y*ratio-14:0});
}
function picker(sections=false){
 el('headline').textContent=sections?'Inhalt':'Seitenübersicht';
 const items=sections?tour[mode][key].zones.filter(z=>/^y\d+$/.test(z[0])):tour.pages.map((k,i)=>[k,title(i)]);
 el('list').replaceChildren(...items.map(([dest,label],i)=>{
  const a=document.createElement('a'),num=document.createElement('span');
  num.textContent=pad(i+1);a.append(num,label);
  if(!sections&&index===i)a.setAttribute('aria-current','page');
  a.href='#'+dest;
  a.onclick=e=>{e.preventDefault();menu.close();if(sections)jump(Number(dest.slice(1)));else go(dest)};
  return a;
 }));
 menu.showModal();menu.scrollTop=0;
}
async function render(){
 const ticket=++seq,id=location.hash.slice(1);
 const next=Object.hasOwn(tour[mode],id)?id:'index';
 const view=tour[mode][next],width=mode==='d'?1366:390;
 const pictures=pngs(next,mode);
 const sheet=document.createElement('div');
 sheet.id='sheet';
 sheet.append(...pictures);
 index=Math.max(0,tour.pages.indexOf(next));
 if(next.startsWith('klasse-')||next.startsWith('fahrerlaubnisklassen-'))index=1;
 const name=next.startsWith('klasse-')?'Klasse '+next.slice(7).toUpperCase():title(index);
 pictures[0].alt='Fahrschule Andreas Günther · '+name+' · Designvorschau';
 for(const [to,raw,x,y,w,h,...extra] of view.zones){
  const nav=Object.hasOwn(tour[mode],to);
  const a=document.createElement(nav?'a':'button');
  const label=to==='zoom'?(raw==='+'?'Foto vergrößern':raw.split(' – ')[0]+' vergrößern'):raw;
  a.setAttribute('aria-label',label);
  a.className='zone';
  Object.assign(a.style,{left:pct(x,width),top:pct(y,view.h),width:pct(w,width),height:pct(h,view.h)});
  if(nav){
   a.href='#'+to;
   if(to===next)a.onclick=e=>{e.preventDefault();jump(0)};
  }else if(to==='menu'||to==='contents')a.onclick=()=>picker(to==='contents');
  else if(to==='zoom')a.onclick=()=>zoom(view,width,extra.length?extra:[x,y,w,h],label);
  else a.onclick=()=>jump(to==='top'?0:Number(to.slice(1)));
  sheet.append(a);
 }
 try{await pictures[0].decode()}catch{if(ticket===seq)el('note').textContent='Bild konnte nicht geladen werden. Bitte erneut versuchen.';return}
 if(ticket!==seq)return;
 key=next;
 for(const id of ['d','m'])el(id).setAttribute('aria-pressed',String(id===mode));
 document.body.dataset.mode=mode;
 document.title=name+' – Fahrschule Andreas Günther · RG Digital Studio';
 el('count').textContent=pad(index+1)+' / 13';
 el('current').textContent=name;
 el('status').textContent=name+' · '+(mode==='m'?'Mobil':'Desktop');
 screenBox.replaceChildren(sheet);screenBox.scrollTop=0;stage.scrollTo(0,0);
 el('note').textContent='RG Digital Studio · Interaktive Designstudie · Keine Live-Website';
}
for(const id of ['m','d'])el(id).onclick=()=>{chosen=true;if(mode!==id){mode=id;render()}};
small.addEventListener('change',()=>{if(!chosen){mode=small.matches?'m':'d';render()}});
el('pick').onclick=()=>picker();
el('prev').onclick=()=>step(-1);el('next').onclick=()=>step(1);
el('full').hidden=!document.fullscreenEnabled;
el('full').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()};
for(const dialog of document.querySelectorAll('dialog')){
 dialog.querySelector('.close').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
}
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
});
addEventListener('hashchange',()=>{document.querySelector('dialog[open]')?.close();render()});
render();
