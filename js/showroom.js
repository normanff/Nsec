(() => {
 const rig=document.querySelector('.rig');
 if(!rig)return;
 const reel=document.querySelector('.reel');
 const slides=[...reel.children];
 const link=rig.querySelector('a');
 const screen=document.querySelector('#screen');
 const dialog=document.querySelector('#zoom');
 const large=dialog.querySelector('img');
 const port=dialog.querySelector('.zoom-port');
 const scale=dialog.querySelector('[data-scale]');
 function setZoom(expanded){
   port.classList.toggle('expanded',expanded);
   scale.setAttribute('aria-pressed',String(expanded));
   scale.textContent=expanded?'Ajustar':'Ampliar';
   port.scrollTo(0,0);
 }
 scale.onclick=()=>setZoom(!port.classList.contains('expanded'));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const compact=matchMedia('(max-width:900px), (pointer:coarse)');
 const caption=document.getElementById('caption');
 const arrows=document.getElementById('nx-arrows');
 let selected=0, start;
 function show(i){
   if(dialog.open)setZoom(false);
   const old=screen.src;
   selected=(i+slides.length)%slides.length;
   const slide=slides[selected];
   slides.forEach(el=>el.removeAttribute('aria-current'));
   slide.setAttribute('aria-current','true');
   const name=slide.dataset.title;
   if(caption)caption.textContent=slide.dataset.caption;
   screen.src=large.src=link.href=slide.href;
   screen.alt=large.alt=slide.dataset.alt;
   link.setAttribute('aria-label','Ampliar '+name);
   dialog.querySelector('strong').textContent=name;
   if(link.animate && !reduced.matches && !dialog.open && old!==screen.src) {
     link.querySelectorAll('.shutter').forEach(node=>node.remove());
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
   if(large.animate && !reduced.matches && dialog.open) large.animate([{opacity:.35,transform:'scale(1.045)'},{opacity:1,transform:'none'}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'});
 }
 if(arrows){
   arrows.hidden=false;
   arrows.querySelectorAll('button').forEach(b=>b.onclick=()=>show(selected+Number(b.dataset.stepDir)));
 }
 slides.forEach((slide,i)=>slide.onclick=e=>{e.preventDefault();show(i)});
 if(dialog.showModal)link.onclick=e=>{
   e.preventDefault();dialog.showModal();show(selected);
 };
 dialog.querySelector('[aria-label="Fechar"]').onclick=()=>dialog.close();
 dialog.onclose=()=>link.focus({preventScroll:true});
 dialog.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>show(selected+Number(b.dataset.dir)));
 for(const el of [rig,reel,dialog]){
   el.addEventListener('keydown',e=>{
     if(el===dialog && port.classList.contains('expanded'))return;
     if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
     e.preventDefault();
     show(selected+(e.key==='ArrowLeft'?-1:1));
     if(el===reel)slides[selected].focus({preventScroll:true});
   });
   el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
   el.addEventListener('touchend',e=>{
     if(!start || (el===dialog && port.classList.contains('expanded')))return;
     const end=e.changedTouches[0], dx=start.clientX-end.clientX, dy=start.clientY-end.clientY;
     start=null;
     if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.8)show(selected+Math.sign(dx));
   });
 }
 rig.onpointermove=e=>{
   if(e.pointerType!=='mouse'||reduced.matches)return;
   const r=rig.getBoundingClientRect();
   link.style.transform='rotateY('+((e.clientX-r.left)/r.width-.5)*9+'deg) rotateX('+(.5-(e.clientY-r.top)/r.height)*7+'deg)';
 };
 rig.onpointerleave=()=>link.style.transform='';
 const charge=document.getElementById('charge');
 if(charge){
   const value=document.getElementById('charge-value');
   const result=document.getElementById('branch-result');
   const flow=charge.closest('.nx-flow');
   const update=()=>{
     const branch=charge.valueAsNumber<25?'low':'high';
     value.value=charge.value+'%';
     charge.setAttribute('aria-valuetext',value.value);
     if(flow.dataset.branch===branch)return;
     flow.dataset.branch=branch;
     result.textContent=branch==='low'?'O relatório recebe o nível de bateria.':'O relatório recebe o espaço livre no aparelho.';
   };
   charge.addEventListener('input',update);
   charge.disabled=false;
   update();
 }
})();
