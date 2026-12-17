(() => {
 const rig=document.querySelector('.rig');
 if(!rig)return;
 const reel=document.querySelector('.reel');
 const slides=[...reel.children];
 const link=rig.querySelector('a');
 const screen=document.querySelector('#screen');
 const dialog=document.querySelector('#zoom');
 const large=dialog.querySelector('img');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let selected=0, start;
 function show(i){
   const old=screen.src;
   selected=(i+slides.length)%slides.length;
   const slide=slides[selected];
   slides.forEach(el=>el.removeAttribute('aria-current'));
   slide.setAttribute('aria-current','true');
   const name=slide.querySelector('span').lastChild.textContent;
   screen.src=large.src=link.href=slide.href;
   screen.alt=large.alt=name+' no UNIO Code';
   link.setAttribute('aria-label','Ampliar '+name);
   dialog.querySelector('strong').textContent=name;
   if(!reduced.matches && !dialog.open && old!==screen.src) {
     link.querySelectorAll('.shutter').forEach(node=>node.remove());
     for(let j=0;j<8;j++){
       const strip=document.createElement('img');
       strip.alt='';strip.src=old;strip.className='shutter';
       strip.style.clipPath='inset(0 '+(87.5-j*12.5)+'% 0 '+j*12.5+'%)';
       link.append(strip);
       strip.animate([{transform:'none'},{transform:'translateY('+(j%2?'':'-')+'103%)'}],
        {duration:530,delay:j*42,fill:'both',easing:'cubic-bezier(.66,0,.24,1)'}).onfinish=()=>strip.remove();
     }
   }
   if(!reduced.matches && dialog.open) large.animate([{opacity:.35,transform:'scale(1.045)'},{opacity:1,transform:'none'}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'});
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
     if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
     e.preventDefault();
     show(selected+(e.key==='ArrowLeft'?-1:1));
     if(el===reel)slides[selected].focus({preventScroll:true});
   });
   el.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
   el.addEventListener('touchend',e=>{
     const end=e.changedTouches[0];
     if(!start||Math.abs(start.clientY-end.clientY)>42)return;
     const dx=start.clientX-end.clientX;
     if(Math.abs(dx)>50)show(selected+Math.sign(dx));
   });
 }
 rig.onpointermove=e=>{
   if(e.pointerType!=='mouse'||reduced.matches)return;
   const r=rig.getBoundingClientRect();
   link.style.transform='rotateY('+((e.clientX-r.left)/r.width-.5)*9+'deg) rotateX('+(.5-(e.clientY-r.top)/r.height)*7+'deg)';
 };
 rig.onpointerleave=()=>link.style.transform='';
})();
