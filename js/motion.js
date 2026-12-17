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

  // Preserve the original text nodes' spaces, emphasis and line breaks.
  const hover=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
  function setupHover(){
    if(!hover.matches)return;
    for(const title of document.querySelectorAll('main :is(h1,h2,h3),footer .contact h2')){
      if(title.querySelector('a,button,input,.lift-word'))continue;
      const nodes=document.createTreeWalker(title,NodeFilter.SHOW_TEXT);
      const texts=[];
      while(nodes.nextNode())if(/\p{L}/u.test(nodes.currentNode.data))texts.push(nodes.currentNode);
      const words=[];
      for(const text of texts){
        const fragment=document.createDocumentFragment();
        for(const part of text.data.split(/(\s+)/)){
          if(!part.trim()){fragment.append(part);continue}
          const word=document.createElement('span');
          word.className='lift-word';
          word.textContent=part;
          words.push(word);
          fragment.append(word);
        }
        // Keep product name and icon as two separate flex items.
        if(text.parentElement===title && title.querySelector('img')){
          const group=document.createElement('span');
          group.className='lift-group';
          group.append(fragment);
          text.replaceWith(group);
        }else text.replaceWith(fragment);
      }
      let wave=[];
      title.addEventListener('pointerenter',event=>{
        if(!hover.matches || event.pointerType!=='mouse')return;
        for(const fx of wave)fx.cancel();
        const reverse=event.clientX>title.getBoundingClientRect().left+title.offsetWidth/2;
        wave=words.map((word,i)=>animate(word,[
          {transform:'translateY(0)',color:'currentColor'},
          {transform:'translateY(-.085em) rotate(-1.3deg)',color:'#ff8888',offset:.36},
          {transform:'translateY(.015em)',offset:.74},
          {transform:'translateY(0)',color:'currentColor'}
        ],660,Math.min(320,(reverse?words.length-1-i:i)*65),'ease-in-out'));
      });
    }
  }
  setupHover();
  hover.addEventListener('change',setupHover);

  // Light follows the pointer only over prose. Leave forms, links and code intact.
  let lightFrame=0;
  document.addEventListener('pointermove',event=>{
    if(!hover.matches || event.pointerType!=='mouse' || lightFrame)return;
    const el=event.target.closest('main p,.screen-card figcaption span');
    if(!el)return;
    lightFrame=requestAnimationFrame(()=>{
      lightFrame=0;
      if(!el.matches(':hover'))return;
      const rect=el.getBoundingClientRect();
      el.style.setProperty('--light-x',event.clientX-rect.left+'px');
      el.style.setProperty('--light-y',event.clientY-rect.top+'px');
    });
  },{passive:true});

  // Magnetism moves the surface a few pixels, keeping the hit target stable.
  const buttons=document.querySelectorAll('.primary:not(:disabled),.talk,.button,.top,.guide-nav a,.gallery-picker button,.world-index a,.viewer button');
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
    const headings=document.querySelectorAll('.block h2,.contact h2,.installation-guide h2,.demo-section h2,.screen-gallery h2,.scope-section h2,.story-intro h2,.launch-notice h2,.pillars article,.panorama a');
    const observer=new IntersectionObserver(items=>{
      for(const {target,isIntersecting} of items){
        if(!isIntersecting)continue;
        observer.unobserve(target);
        if(target.matches(':focus-within'))continue;
        const row=target.matches('article,a');
        const rank=row ? Array.from(target.parentElement.children).indexOf(target) : 0;
        if(compact.matches){
          animate(target,[{opacity:.55,transform:'translateY(15px)'},{opacity:1,transform:'none'}],490,rank*35);
          continue;
        }
        animate(target,[
          {opacity:.22,translate:'0 42px',rotate:row?'3deg':'-2deg',clipPath:'inset(0 0 78% 0)'},
          {opacity:1,translate:'0 0',rotate:'0deg',clipPath:'inset(-12% -12% -12% -12%)'}
        ],780,rank*62);
      }
    },{rootMargin:'0px 0px -4% 0px'});
    headings.forEach(el=>{
      // On phones the parent section already handles these entrances.
      if(compact.matches && el.closest('.installation-guide,.demo-section,.scope-section,.screen-gallery,.launch-notice,.contact,.pillars'))return;
      observer.observe(el);
    });
  }

  const response=document.querySelector('#exercise-result');
  if(response)new MutationObserver(()=>{
    const win=response.dataset.correct==='true';
    animate(response,win?[{scale:.92},{scale:1.04},{scale:1}]:[{translate:'0 0'},{translate:'-9px 0'},{translate:'7px 0'},{translate:'-4px 0'},{translate:'0 0'}],490);
    if(!win || reduced.matches)return;
    const box=response.getBoundingClientRect();
    for(let i=0;i<26;i++){
      const spark=document.createElement('i');
      spark.setAttribute('aria-hidden','true');
      spark.style.cssText='position:fixed;z-index:30;pointer-events:none;width:5px;height:10px;left:'+ (box.left+box.width/2)+'px;top:'+box.top+'px;background:'+['#ff575e','#fafafa','#80e9c4'][i%3];
      document.body.append(spark);
      const dx=(Math.random()-.5)*Math.min(540,innerWidth*.84);
      const fx=animate(spark,[{opacity:1,transform:'translate(0,0)'},{opacity:1,transform:'translate('+dx*.8+'px,-'+(45+Math.random()*110)+'px) rotate(145deg)'},{opacity:0,transform:'translate('+dx+'px,65px) rotate(440deg)'}],850+Math.random()*420);
      fx.finished.then(()=>spark.remove(),()=>spark.remove());
    }
  }).observe(response,{childList:true});
  const viewer=document.querySelector('#viewer img');
  if(viewer)viewer.addEventListener('load',()=>animate(viewer,[{clipPath:'inset(0 92% 0 0)',scale:1.06},{clipPath:'inset(0)',scale:1}],540));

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
        if(reduced.matches || event.pointerType!=='mouse')return;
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
