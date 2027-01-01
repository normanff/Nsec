(() => {
 const rig=document.querySelector('.rig');
 if(!rig)return;
 const reel=document.querySelector('.reel');
 const slides=[...reel.children];
 const link=rig.querySelector('a');
 const screen=document.querySelector('#screen');
 const dialog=document.querySelector('#zoom');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const compact=matchMedia('(max-width:900px), (pointer:coarse)');
 const caption=document.getElementById('caption');
 const arrows=document.getElementById('nx-arrows');
 let selected=0, start;
 // The beam reveals the selected screenshot without affecting the full-size viewer.
 const effects=new Set();
 const circuits=rig.querySelector('.nx-traces use');
 function animate(el,frames,duration){
   const fx=el.animate(frames,{duration,easing:'cubic-bezier(.22,.68,.2,1)'});
   effects.add(fx);
   fx.onfinish=fx.oncancel=()=>effects.delete(fx);
   return fx;
 }
 function scanScreen(old,direction){
   const speed=compact.matches?620:840;
   const overlay=document.createElement('img');
   overlay.src=old;
   overlay.alt='';
   overlay.className='shutter';
   const beam=document.createElement('div');
   beam.className='nx-beam';
   link.append(overlay,beam);
   const wipe=animate(overlay,[{clipPath:'inset(0 0 0 0)'},{clipPath:direction>0?'inset(0 0 0 100%)':'inset(0 100% 0 0)'}],speed);
   wipe.addEventListener('finish',()=>overlay.remove());
   const slide=animate(beam,[{transform:'translateX('+(-50*direction)+'%)'},{transform:'translateX('+(50*direction)+'%)'}],speed);
   slide.addEventListener('finish',()=>beam.remove());
   animate(rig,[{scale:1},{scale:.96,offset:.26},{scale:1.018,offset:.68},{scale:1}],speed+120);
   animate(circuits,[{strokeDashoffset:direction>0?40:-1150},{strokeDashoffset:direction>0?-1150:40}],speed+300);
   animate(caption,[{opacity:.3,translate:'0 9px'},{opacity:1,translate:'0 0'}],400);
 }
 function clearTransition(){
   for(const fx of effects)fx.cancel();
   effects.clear();
   link.querySelector('.nx-beam')?.remove();
   link.style.transform='';
   for (const node of link.querySelectorAll('.shutter')) {
     node.getAnimations().forEach(fx=>fx.cancel());
     node.remove();
   }
 }
 reduced.addEventListener('change',clearTransition);
 function show(i){
   const old=screen.currentSrc || screen.src;
   const direction=i<selected?-1:1;
   selected=(i+slides.length)%slides.length;
   const slide=slides[selected];
   slides.forEach(el=>el.removeAttribute('aria-current'));
   slide.setAttribute('aria-current','true');
   const name=slide.dataset.title;
   if(caption)caption.textContent=slide.dataset.caption;
   if (link.href !== slide.href) {
     screen.src = slide.href;
     screen.removeAttribute('srcset');
     link.href = slide.href;
   }
   screen.alt=slide.dataset.alt;
   link.setAttribute('aria-label','Ampliar '+name);
   clearTransition();
   if(link.animate && !reduced.matches && !dialog.open && old!==screen.src && !screen.srcset) {
     if(circuits){scanScreen(old,direction);return}
     const panes=compact.matches?5:8;
     for(let j=0;j<panes;j++){
       const strip=document.createElement('img');
       strip.alt='';strip.src=old;strip.className='shutter';
       strip.style.clipPath='inset(0 '+(100-(j+1)*100/panes)+'% 0 '+(j*100/panes)+'%)';
       link.append(strip);
       strip.animate([{transform:'none'},{transform:'translateY('+(j%2?'':'-')+'103%)'}],
        {duration:compact.matches?420:530,delay:j*(compact.matches?26:42),fill:'both',easing:compact.matches?'cubic-bezier(.33,.08,.18,1)':'cubic-bezier(.66,0,.24,1)'}).onfinish=()=>strip.remove();
     }
   }
 }
 if(arrows){
   arrows.hidden=false;
   arrows.querySelectorAll('button').forEach(b=>b.onclick=()=>show(selected+Number(b.dataset.stepDir)));
 }
 slides.forEach((slide,i)=>slide.onclick=e=>{e.preventDefault();show(i)});
 for(const el of [rig,reel]){
   el.addEventListener('keydown',e=>{
     if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
     e.preventDefault();
     show(selected+(e.key==='ArrowLeft'?-1:1));
     if(el===reel)slides[selected].focus({preventScroll:true});
   });
   el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
   el.addEventListener('touchcancel',()=>{start=null},{passive:true});
   el.addEventListener('touchend',e=>{
     if(!start)return;
     const end=e.changedTouches[0], dx=start.clientX-end.clientX, dy=start.clientY-end.clientY;
     start=null;
     if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.8)show(selected+Math.sign(dx));
   });
 }
 rig.onpointermove=e=>{
   if(e.pointerType!=='mouse'||reduced.matches)return;
   if(dialog.open)return;
   const r=rig.getBoundingClientRect();
   link.style.transform='rotateY('+((e.clientX-r.left)/r.width-.5)*9+'deg) rotateX('+(.5-(e.clientY-r.top)/r.height)*7+'deg)';
 };
 rig.onpointerleave=()=>link.style.transform='';

})();

(() => {
  const track = document.querySelector('#capturas');
  if (!track) return;
  const picker = document.querySelector('.gallery-picker');
  const [prev,next] = picker.querySelectorAll('button');
  const count = picker.querySelector('[role=status]');
  const cards = [...track.children];
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const number = value => String(value).padStart(2,'0');
  let current = -1, pending = null;
  let stride;
  function sync() {
    const index = Math.max(0,Math.min(cards.length-1,Math.round(track.scrollLeft / stride)));
    if(index===pending)pending=null;
    if (index === current) return;
    current = index;
    cards.forEach((card,i)=>card.classList.toggle('is-current',i===index));
    count.textContent = number(index+1)+' / '+number(cards.length);
  }
  function measure() {
    stride = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
    sync();
  }
  function go(index) {
    const target = (index+cards.length)%cards.length;
    pending=target;
    track.scrollTo({left:stride*target,behavior:reduced.matches || Math.abs(target-current)>1?'instant':'smooth'});
  }
  prev.onclick = ()=>go((pending??current)-1);
  next.onclick = ()=>go((pending??current)+1);
  for(const event of ['pointerdown','wheel'])track.addEventListener(event,()=>pending=null,{passive:true});
  track.addEventListener('scrollend',()=>{if(current===pending)pending=null});
  track.addEventListener('scroll',sync,{passive:true});
  track.addEventListener('keydown',event=>{
    if(event.ctrlKey || event.altKey || event.metaKey)return;
    const index = {ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:cards.length-1}[event.key];
    if(index===undefined)return;
    event.preventDefault();
    if(event.target!==track)cards[(index+cards.length)%cards.length].querySelector('a').focus({preventScroll:true});
    go(index);
  });
  measure();
  if('ResizeObserver' in window)new ResizeObserver(measure).observe(track);
  else window.addEventListener('resize',measure);
  picker.hidden = false;
})();
