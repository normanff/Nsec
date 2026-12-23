(() => {
  if(!Element.prototype.animate) return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const compact=matchMedia('(max-width:900px), (pointer:coarse)');
  const active=new Set();
  const ease='cubic-bezier(.2,.88,.25,1)';
  function animate(node,frames,duration,delay=0,easing=ease) {
    if (reduced.matches || !node) return;
    const animation=node.animate(frames,{duration,delay,easing,fill:'backwards'});
    active.add(animation);
    animation.oncancel=animation.onfinish=()=>active.delete(animation);
    return animation;
  }

  // Follow the actual line under the pointer without splitting words or moving text.
  const hover=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  const headings='main :is(h1,h2,h3),footer .contact h2';
  const prose='main p,.screen-card figcaption span';
  let lit=null, lightFrame=0, x=0, y=0, position=0, isTitle=false;
  function clearLight(){
    cancelAnimationFrame(lightFrame);
    lightFrame=0;
    if(!lit)return;
    lit.classList.remove('type-glint','read-line');
    lit.style.removeProperty('--reading-position');
    lit=null;
  }
  function illuminate(){
    lightFrame=0;
    if(!lit?.matches(':hover'))return clearLight();
    const rect=lit.getBoundingClientRect();
    let goal=x-rect.left;
    if(isTitle){
      position+=(goal-position)*.22;
    }else{
      const style=getComputedStyle(lit);
      const line=parseFloat(style.lineHeight)||parseFloat(style.fontSize)*1.5;
      const top=parseFloat(style.paddingTop);
      goal=top+(Math.floor(Math.max(0,y-rect.top-top)/line)+.5)*line;
      position=goal;
    }
    lit.style.setProperty('--reading-position',position.toFixed(1)+'px');
    if(Math.abs(goal-position)>.4)lightFrame=requestAnimationFrame(illuminate);
  }
  document.addEventListener('pointermove',event=>{
    if(!hover.matches || event.pointerType!=='mouse' || event.buttons)return clearLight();
    const el=event.target.closest(headings+','+prose);
    if(!el || el.closest('a,button') || el.querySelector('a,button,input,code,svg'))return clearLight();
    if(lit===el && !isTitle && y===event.clientY)return;
    x=event.clientX;y=event.clientY;
    if(lit!==el){
      clearLight();
      lit=el;
      isTitle=el.matches(headings);
      const box=el.getBoundingClientRect();
      position=x-box.left+(x<box.left+box.width/2?-90:90);
      el.classList.add(isTitle?'type-glint':'read-line');
    }
    if(!lightFrame)lightFrame=requestAnimationFrame(illuminate);
  },{passive:true});
  hover.addEventListener('change',clearLight);
  document.addEventListener('pointerleave',clearLight);
  document.addEventListener('scroll',clearLight,{passive:true});
  window.addEventListener('blur',clearLight);

  // Magnetism moves the surface a few pixels, keeping the hit target stable.
  const buttons=document.querySelectorAll('.primary:not(:disabled),.talk,.button,.top,.guide-nav a,.gallery-picker button');
  for(const el of buttons){
    let frame=0;
    function reset(){
      cancelAnimationFrame(frame);
      frame=0;
      el.style.removeProperty('translate');
      el.style.removeProperty('transition');
    }
    el.addEventListener('pointermove',e=>{
      if(reduced.matches || e.pointerType!=='mouse' || frame)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        if(reduced.matches)return;
        const box=el.getBoundingClientRect();
        const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height;
        el.style.setProperty('--hot-x',100*x+'%');
        el.style.setProperty('--hot-y',100*y+'%');
        el.style.transition='translate .24s ease-out,background-color .24s,color .24s';
        el.style.translate=((x-.5)*Math.min(14,box.width*.16))+'px '+((y-.5)*8)+'px';
      });
    });
    el.addEventListener('pointerleave',()=>{
      const offset=el.style.translate;
      reset();
      if(offset)animate(el,[{translate:offset},{translate:'0 0'}],350);
    });
    reduced.addEventListener('change',reset);
    // A finger resting on a button may be starting a scroll. Confirm a tap first.
    el.addEventListener('pointerdown',event=>{
      if(event.pointerType!=='touch')animate(el,[{scale:1},{scale:.93,offset:.28},{scale:1.035,offset:.65},{scale:1}],440);
    });
    el.addEventListener('click',event=>{
      if(event.pointerType==='touch')animate(el,[{scale:1},{scale:.965,offset:.35},{scale:1}],285);
    });
  }

  // Stagger panels within each section without splitting their accessible labels.
  if ('IntersectionObserver' in window){
    const headings=document.querySelectorAll('.block h2,.contact h2,.screen-gallery h2');
    const observer=new IntersectionObserver(items=>{
      for(const {target,isIntersecting} of items){
        if(!isIntersecting)continue;
        observer.unobserve(target);
        if(target.matches(':focus-within'))continue;
        if(compact.matches){
          animate(target,[{opacity:.55,transform:'translateY(15px)'},{opacity:1,transform:'none'}],490);
          continue;
        }
        animate(target,[
          {opacity:.22,translate:'0 42px',rotate:'-1deg',clipPath:'inset(0 0 78% 0)'},
          {opacity:1,translate:'0 0',rotate:'0deg',clipPath:'inset(-12% -12% -12% -12%)'}
        ],620);
      }
    },{rootMargin:'0px 0px -4% 0px'});
    headings.forEach(el=>{
      // Only reveal a heading when its parent has no entrance of its own.
      if(el.closest('.feature,.behind,.contact'))return;
      observer.observe(el);
    });
  }

  // A short-lived light trace follows fast sweeps across the artwork.
  const zone=document.querySelector('.cover,.showroom,.profile');
  if(zone && matchMedia('(pointer:fine)').matches){
    const trail=document.createElement('canvas');
    trail.setAttribute('aria-hidden','true');
    trail.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen';
    const c=trail.getContext('2d');
    if(c){
      zone.append(trail);
      let points=[],running=0;
      function draw(now){
        points=points.filter(p=>now-p.t<340);
        c.clearRect(0,0,trail.width,trail.height);
        if(!points.length || reduced.matches){running=0;points=[];return}
        c.lineCap='round';
        for(let i=1;i<points.length;i++){
          const a=points[i-1], b=points[i],life=1-(now-a.t)/340;
          if(b.t-a.t>80)continue;
          for(let j=0;j<3;j++){
            const dy=(1-life)*(j-1)*19;
            c.beginPath();
            c.moveTo(a.x,a.y+dy);c.lineTo(b.x,b.y+dy);
            c.strokeStyle=j===1?'#ff514f':'#ff1b32';
            c.lineWidth=life*(j===1?2.5:1);
            c.globalAlpha=life*.85;c.stroke();
          }
        }
        running=requestAnimationFrame(draw);
      }
      zone.addEventListener('pointermove',event=>{
        if(reduced.matches || event.pointerType!=='mouse' || event.target.closest('p,h1,h2,h3'))return;
        const rect=zone.getBoundingClientRect();
        if(trail.width!==zone.clientWidth || trail.height!==zone.clientHeight){
          trail.width=zone.clientWidth;trail.height=zone.clientHeight;
        }
        points.push({x:event.clientX-rect.left,y:event.clientY-rect.top,t:performance.now()});
        if(points.length>55)points.shift();
        if(!running)running=requestAnimationFrame(draw);
      });
      zone.addEventListener('pointerleave',()=>points=[]);
    }
  }
  reduced.addEventListener('change',()=>{if(reduced.matches)for(const a of active)a.cancel()});
})();
