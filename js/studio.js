(() => {
  document.documentElement.classList.add('js');
  const menu = document.querySelector('#menu');
  const nav = document.querySelector('#nav');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  // Track only product images, including changes made by the slide viewer.
  const previews = document.querySelectorAll(
    '.glass > img, #screen, .screen-card img, .zoom-port img, .reel img'
  );
  const visibleLoaders = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          entry.target.classList.toggle('shimmer', entry.isIntersecting && entry.target.classList.contains('is-loading'));
        }
      })
    : null;
  function syncPreview(image) {
    const pending = image.hasAttribute('src') && !image.complete;
    image.classList.toggle('is-loading', pending);
    if (pending) {
      image.parentElement.setAttribute('aria-busy', 'true');
      visibleLoaders?.observe(image);
    } else {
      image.parentElement.removeAttribute('aria-busy');
      visibleLoaders?.unobserve(image);
      image.classList.remove('shimmer');
    }
  }
  const sourceChanges = new MutationObserver(records => {
    for (const {target} of records) syncPreview(target);
  });
  for (const image of previews) {
    image.addEventListener('load', () => syncPreview(image));
    image.addEventListener('error', () => syncPreview(image));
    sourceChanges.observe(image, {attributes: true, attributeFilter: ['src', 'srcset']});
    syncPreview(image);
  }
  const head = nav.closest('.head');
  for (const link of nav.querySelectorAll('a')) {
    const label = link.textContent;
    link.setAttribute('aria-label', label);
    link.replaceChildren(...Array.from(label, (letter, index) => {
      const span = document.createElement('span');
      span.setAttribute('aria-hidden', 'true');
      span.style.setProperty('--letter', index);
      span.textContent = letter;
      return span;
    }));
  }
  let beamFrame;
  head.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType !== 'mouse') return;
    cancelAnimationFrame(beamFrame);
    beamFrame = requestAnimationFrame(() => {
      const bounds = head.getBoundingClientRect();
      head.style.setProperty('--beam', (event.clientX - bounds.left) + 'px');
    });
  });
  function toggle(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    nav.classList.toggle('open', open);
  }
  menu.onclick = () => toggle(!nav.classList.contains('open'));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggle(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      toggle(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!nav.contains(e.target) && e.target !== menu) toggle(false);
  });
  matchMedia('(max-width:780px)').addEventListener('change',()=>toggle(false));
  const copy = document.querySelector('#copy');
  if (navigator.clipboard) copy.hidden = false;
  copy.onclick = async () => {
    const link = document.querySelector('.contact a');
    const status = document.querySelector('#feedback');
    try {
      await navigator.clipboard.writeText(link.textContent.trim());
      status.textContent = 'E-mail copiado.';
    } catch {
      status.textContent = 'Selecione o endereço acima para copiar.';
    }
  };
  const running=new Set();
  function animate(el,frames,options){
    if(motion.matches||!el.animate)return;
    const fx=el.animate(frames,options);
    running.add(fx);
    fx.oncancel=fx.onfinish=()=>running.delete(fx);
  }
  motion.addEventListener('change',()=>{if(motion.matches)for(const fx of running)fx.cancel()});
  if ('IntersectionObserver' in window && Element.prototype.animate) {
    const reveal = new IntersectionObserver(entries => {
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        if (motion.matches || target.matches(':focus-within')) continue;
        const phone=matchMedia('(max-width:900px), (pointer:coarse)').matches;
        animate(target,[{opacity:phone ? .58 : .4,transform:phone?'translateY(14px)':'translateY(28px)'},{opacity:1,transform:'none'}],
          {duration:phone?480:650,easing:'cubic-bezier(.17,.7,.24,1)'});
      }
    }, {threshold:.09});
    document.querySelectorAll('.behind,.contact').forEach(el=>reveal.observe(el));
  }
  const art = document.querySelector('.drawing');
  if (!art) return;
  const canvas = art.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let width, height, scale, origin, mobile, time=0, frame=0, last=0, until=0;
  let x=0, y=0, aimX=0, aimY=0, visible=true;
  const {sin,cos,PI,exp} = Math;
  function shape(u,v) {
    const a=v-.5, t=time;
    const center=.57+.22*a+.036*sin(t*.4)+.048*x;
    const dx=u-center;
    const ridge=exp(-dx*dx*20);
    const rise=exp(-((u-.31)*(u-.31))*24);
    return [u*1100-32 + 73*sin(v*4+u*5+t*.25)*ridge,
      420 - u*146 + 132*a + (54+57*a)*sin(u*11+v*2.7+t*.35)
      - (208+38*cos(t*.65)+y*62)*ridge*cos(a*3.65+dx*4)
      + (100+22*x)*rise*sin(v*3.8+u*3.4+t*.28)
      + 107*exp(-((u-.86)*(u-.86))*39)*cos(v*5.2+t*.32)];
  }

  // Assemble the mesh from three illuminated strokes of the studio monogram.
  const launch=performance.now();
  let waveStart=-2000, waveX=0, waveY=0, radius=0;
  let opening=motion.matches?1:0, pointerX=-999, pointerY=-999, impulse=0;
  function surface(u,v) {
    const p=shape(u,v);
    if(opening<1){
      const fraction=Math.max(0,Math.min(1,(opening-.22*v)/.78));
      const progress=fraction*fraction*(3-2*fraction);
      const segment=Math.min(2,Math.floor(u*3)), q=u*3-segment;
      const sx=338+segment*114+q*114+(v-.5)*52;
      const sy=segment===1?173+q*300:473-q*300;
      p[0]+=(sx-p[0])*(1-progress);
      p[1]+=(sy-p[1])*(1-progress)+sin(progress*PI)*58*cos(u*8+v*5);
    }
    if(impulse>.01){
      const dx=p[0]-pointerX,dy=p[1]-pointerY,d=dx*dx+dy*dy;
      if(d<95000){
        const push=impulse*1.5*exp(-d/13500);
        p[0]+=dx*push;p[1]+=dy*push;
      }
    }
    if(radius>0 && radius<840){
      const dx=p[0]-waveX, dy=p[1]-waveY;
      const d=Math.sqrt(dx*dx+dy*dy)+1;
      const delta=(d-radius)/54;
      if(Math.abs(delta)<3){
        const kick=96*exp(-delta*delta)*(1-radius/840)/d;
        p[0]+=dx*kick;p[1]+=dy*kick;
      }
    }
    return p;
  }
  // Keep the same sparkle distribution without rerunning the generator per frame.
  let seed=519;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const dust=Array.from({length:1750},()=>({
    u:rand(),v:rand(),offset:(rand()-.5)*420*rand(),size:.25+rand()**5*1.6,alpha:.09+rand()**3*.74
  }));
  function scene(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();
    ctx.translate(origin, height*.49-325*scale);
    ctx.scale(scale,scale);
    const fade=ctx.createLinearGradient(0,0,900,0);
    fade.addColorStop(0,'rgba(205,17,32,0)');
    fade.addColorStop(.17,'rgba(218,17,28,.3)');
    fade.addColorStop(.5,'#ff191e');
    fade.addColorStop(.82,'#ff2a2a');
    fade.addColorStop(1,'#e21225');
    ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=fade;
    const particles=mobile?680:dust.length;
    for(let i=0;i<particles;i++){
      const {u,v,offset,size,alpha}=dust[i];
      const [px,py]=surface(u,v);
      ctx.globalAlpha=alpha;
      ctx.fillRect(px+offset*.37,py+offset,size,size);
    }
    // The smaller mesh still samples all three corners of the opening mark.
    const lines=mobile?60:104, steps=mobile?90:200;
    ctx.strokeStyle=fade;
    for(let i=0;i<=lines;i++){
      const v=i/lines;
      const dots=i%4===0;
      ctx.beginPath();
      for(let j=0;j<=steps;j++){
        const [px,py]=surface(j/steps,v);
        ctx.lineTo(px,py);
        if(mobile && dots){ctx.globalAlpha=.6;ctx.fillRect(px,py,1.28,1.28)}
      }
      const strength=.16+.62*(.5+.5*cos(v*18+time*.31))**2;
      ctx.globalAlpha=strength;
      ctx.lineWidth=mobile?1:.85;
      ctx.stroke();
      if(i%3===0){
        ctx.globalAlpha=.045*strength;
        ctx.lineWidth=14;
        ctx.stroke();
      }
      if(!mobile && dots){
        ctx.globalAlpha=.6;
        for(let j=0;j<108;j++){
          const [px,py]=surface(j/108,v);
          ctx.fillRect(px,py,1.28,1.28);
        }
      }
    }
    ctx.restore();
  }
  function tick(now){
    frame=0;
    if (!visible || document.hidden) return;
    if (now-last>=(mobile?15:32) || motion.matches) {
      const dt=Math.min(50,now-last);
      if(!motion.matches){
        time+=dt/1000;
        x+=(aimX-x)*.12;
        y+=(aimY-y)*.12;
      }
      opening=motion.matches?1:Math.min(1,Math.max(0,(now-launch-190)/1550));
      radius=motion.matches?0:(now-waveStart)*.72;
      impulse*=.92;
      last=now;
      scene();
    }
    if (!motion.matches && now<until) frame=requestAnimationFrame(tick);
  }
  function wake(ms){
    until=Math.max(until,performance.now()+ms);
    if(!frame && !motion.matches && visible)frame=requestAnimationFrame(tick);
  }
  function resize(){
    mobile=innerWidth<=780;
    const dpr=Math.min(devicePixelRatio,mobile?1.5:1.7);
    const w=Math.round(art.clientWidth*dpr),h=Math.round(art.clientHeight*dpr);
    if(width===w && height===h)return;
    width=canvas.width=w;
    height=canvas.height=h;
    scale=Math.min(width/(mobile?725:1450),height/(mobile?540:635));
    origin=width*(mobile ? .51 : .765)-scale*520;
    scene();
  }
  resize();
  art.querySelector('img').hidden=true;
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(art);
  else window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake(1800)});
  motion.addEventListener('change',()=>{opening=1;time=x=y=aimX=aimY=impulse=radius=0;waveStart=-2000;scene();wake(1800)});
  art.parentElement.addEventListener('pointermove',event=>{
    if(motion.matches || event.pointerType==='touch')return;
    const box=art.getBoundingClientRect();
    const ratio=width/box.width;
    pointerX=((event.clientX-box.left)*ratio-origin)/scale;
    pointerY=((event.clientY-box.top)*ratio-height*.49)/scale+325;
    impulse=1;
    aimX=(event.clientX-box.left)/box.width*2-1;
    aimY=(event.clientY-box.top)/box.height*2-1;
    wake(1100);
  });
  art.addEventListener('click',event=>{
    if(motion.matches)return;
    const box=art.getBoundingClientRect(),ratio=width/box.width;
    waveX=((event.clientX-box.left)*ratio-origin)/scale;
    waveY=((event.clientY-box.top)*ratio-height*.49)/scale+325;
    waveStart=performance.now();
    wake(1600);
  });
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)wake(4200);
  }).observe(art);
  wake(4600);
})();
