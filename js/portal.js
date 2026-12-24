(() => {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const finger=matchMedia('(hover:none), (pointer:coarse)');
  const cards=document.querySelectorAll('.portal');
  const nativePortal='onpageswap' in window && CSS.supports('view-transition-name: product-portal');

  // Thresholds separate entry and exit, so the layers stay still near the boundary.
  const observer='IntersectionObserver' in window && new IntersectionObserver(entries=>{
    for(const {target,intersectionRatio} of entries){
      if(intersectionRatio>=.68 || intersectionRatio<=.22){
        target.closest('.portal').classList.toggle('open-layers',intersectionRatio>=.68);
      }
    }
  },{threshold:[.22,.68]});

  for(const card of cards){
    const art=card.querySelector('.portal-art');
    const field=card.querySelector('.glints');
    const side=card.dataset.design==='nexus'?1:-1;
    let frame=0,px=0,py=0;
    function close(){
      cancelAnimationFrame(frame);
      frame=0;
      card.classList.remove('open-layers');
      for(const key of ['--pitch','--yaw','--hot-x','--hot-y'])art.style.removeProperty(key);
    }
    function adapt(){
      close();
      if(!observer)return;
      observer.unobserve(art);
      if(!reduced.matches && finger.matches)observer.observe(art);
    }
    adapt();
    finger.addEventListener('change',adapt);
    reduced.addEventListener('change',adapt);

    function aim(){
      frame=0;
      const rect=art.getBoundingClientRect();
      const x=Math.min(1,Math.max(0,(px-rect.left)/rect.width));
      const y=Math.min(1,Math.max(0,(py-rect.top)/rect.height));
      art.style.setProperty('--pitch',10+(0.5-y)*19+'deg');
      art.style.setProperty('--yaw',side*9+(x-.5)*25+'deg');
      art.style.setProperty('--hot-x',100*x+'%');
      art.style.setProperty('--hot-y',100*y+'%');
    }
    card.addEventListener('pointermove',event=>{
      if(event.pointerType==='touch'||finger.matches||reduced.matches)return;
      card.classList.add('open-layers');
      px=event.clientX;py=event.clientY;
      if(!frame)frame=requestAnimationFrame(aim);
    },{passive:true});
    card.addEventListener('pointerleave',()=>{if(!finger.matches)close()});

    function spark(count){
      field.replaceChildren();
      if(!field.animate)return;
      for(let n=0;n<count;n++){
        const star=document.createElement('i');
        const angle=n*2.4;
        const dx=54*Math.cos(angle),dy=34*Math.sin(angle);
        const ray=s=>'translate('+dx*s+'cqw,'+dy*s+'cqw) rotate('+angle+'rad)';
        field.append(star);
        const burst=star.animate([
          {transform:ray(.35),opacity:0},
          {opacity:1,offset:.5},
          {transform:ray(1.2)+' scaleX(6)',opacity:0}
        ],{duration:490+n%4*84,easing:'ease-out'});
        burst.onfinish=burst.oncancel=()=>star.remove();
      }
    }
    card.addEventListener('pointerenter',e=>{
      if(!finger.matches&&!reduced.matches&&e.pointerType==='mouse'){
        card.classList.add('open-layers');
        spark(24);
      }
    });

    // Keep native navigation, modifier clicks and history intact.
    card.addEventListener('click',e=>{
      if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||reduced.matches)return;
      if(nativePortal){
        card.classList.add('departing');
        return;
      }
      if(!art.animate)return;
      e.preventDefault();
      if(card.classList.contains('departing'))return;
      card.classList.add('departing');
      art.animate([{transform:'scale(1)'},{transform:'scale(1.15)',opacity:0}],
        {duration:finger.matches?240:320,easing:'ease-in',fill:'forwards'}).onfinish=()=>location.assign(card.href);
    });
    window.addEventListener('pageshow',()=>{
      if(!card.classList.contains('departing'))return;
      card.classList.remove('departing');
      art.getAnimations().forEach(fx=>fx.cancel());
    });
  }
})();
