(() => {
  const viewer = document.querySelector('dialog.fan');
  if (!viewer?.showModal) return;
  const stage = viewer.querySelector('.fan-stage');
  const front = viewer.querySelector('.fan-front');
  const port = viewer.querySelector('.zoom-port');
  const photo = port.querySelector('img');
  const zoom = viewer.querySelector('[data-scale]');
  const visit = viewer.querySelector('.fan-visit');
  const title = viewer.querySelector('strong');
  const wings = [...viewer.querySelectorAll('.fan-wing')];
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const number = n => String(n).padStart(2,'0');
  const running = new Set();
  let trigger, items, index, touch, updateStage;

  function stop() {
    for (const animation of running) animation.cancel();
    running.clear();
  }
  function move(el, frames, duration, delay=0) {
    if (reduced.matches || !el.animate) return;
    const animation = el.animate(frames, {
      duration, delay, fill:'backwards', easing:'cubic-bezier(.2,.8,.2,1)'
    });
    running.add(animation);
    animation.onfinish = animation.oncancel = () => running.delete(animation);
  }
  reduced.addEventListener('change',stop);

  function magnify(enabled) {
    viewer.classList.toggle('expanded',enabled);
    zoom.setAttribute('aria-pressed',String(enabled));
    zoom.textContent = enabled ? 'Ajustar' : 'Ampliar';
    port.tabIndex = enabled ? 0 : -1;
    port.scrollTo(0,0);
    if (enabled) port.focus({preventScroll:true});
  }
  function render() {
    const item = items[index];
    title.textContent = item.name;
    viewer.querySelector('.fan-count').textContent = number(index+1)+' / '+number(items.length);
    photo.src = item.src;
    photo.alt = item.alt;
    const world = Boolean(item.href);
    viewer.classList.toggle('worlds',world);
    zoom.hidden = world;
    visit.hidden = !world;
    if (world) {
      visit.href = item.href;
      visit.setAttribute('aria-label','Explorar o mundo '+item.name);
      viewer.querySelector('.fan-world b').textContent = item.name;
      viewer.querySelector('.fan-world small').textContent = number(index+1);
    }
    for (const wing of wings) {
      const neighbor = items[(index + Number(wing.dataset.dir) + items.length) % items.length];
      wing.style.backgroundImage = 'url("'+neighbor.src+'")';
      wing.setAttribute('aria-label','Ver '+neighbor.name);
    }
  }
  function step(dir) {
    stop();
    magnify(false);
    const next = wings[dir===1 ? 1 : 0];
    const previous = wings[dir===1 ? 0 : 1];
    const start = getComputedStyle(next).transform;
    index = (index+dir+items.length)%items.length;
    render();
    updateStage?.(index);
    // The neighboring card takes the front position as the old cover slides back.
    move(previous,[{transform:'none',filter:'brightness(1)'},{}],490);
    move(next,[{opacity:0,transform:'scale(.85)'},{}],420,80);
    move(front,[{transform:start,filter:'brightness(.75)'},{transform:'none',filter:'brightness(1)'}],490);
  }
  function open(event, slides, position, onChange) {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    trigger = event.currentTarget;
    items = slides;
    index = position;
    updateStage = onChange;
    const from = trigger.getBoundingClientRect();
    magnify(false);
    render();
    viewer.showModal();
    const to = front.getBoundingClientRect();
    const dx = from.left-to.left+(from.width-to.width)/2;
    const dy = from.top-to.top+(from.height-to.height)/2;
    const scale = Math.min(1,from.width/to.width,from.height/to.height);
    move(front,[{transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')',opacity:.55},{transform:'none',opacity:1}],520);
    for(const wing of wings) move(wing,[{transform:'scale(.87)',opacity:0},{}],580,125);
  }
  function bind(link, action) {
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click',action);
  }
  const worlds = [...document.querySelectorAll('.panorama a')];
  const atlas = worlds.map(link=>({
    href:link.href, src:link.querySelector('img').dataset.art,
    name:link.querySelector('b').textContent, alt:'Ilustração de '+link.querySelector('b').textContent
  }));
  worlds.forEach((link,i)=>bind(link,event=>open(event,atlas,i)));

  const links = [...document.querySelectorAll('.screen-card a')];
  const shots = links.map(link=>({
    src:link.href, name:link.closest('figure').querySelector('strong').textContent, alt:link.querySelector('img').alt
  }));
  links.forEach((link,i)=>bind(link,event=>open(event,shots,i)));

  const laptop = document.querySelector('.laptop');
  if (laptop) {
    const reel = [...document.querySelectorAll('.reel a')];
    const slides = reel.map(link=>({src:link.href,name:link.dataset.title,alt:link.dataset.alt}));
    bind(laptop,event=>open(event,slides,reel.findIndex(a=>a.hasAttribute('aria-current')),i=>reel[i].click()));
  }
  viewer.querySelectorAll('[data-dir]').forEach(button=>{
    button.onclick = ()=>step(Number(button.dataset.dir));
  });
  zoom.onclick = ()=>{stop();magnify(!viewer.classList.contains('expanded'))};
  photo.onclick = ()=>{
    if(!zoom.hidden && !viewer.classList.contains('expanded'))zoom.click();
  };
  viewer.querySelector('[data-close]').onclick = ()=>viewer.close();
  viewer.onclose = ()=>{
    stop();
    touch = null;
    trigger?.focus({preventScroll:true});
  };
  viewer.addEventListener('click',event=>{
    if(event.target===viewer || event.target===stage)viewer.close();
  });
  viewer.addEventListener('keydown',event=>{
    if(event.target===port && viewer.classList.contains('expanded'))return;
    if(event.key!=='ArrowLeft' && event.key!=='ArrowRight')return;
    event.preventDefault();
    step(event.key==='ArrowLeft'?-1:1);
  });
  stage.addEventListener('touchstart',event=>{
    touch = !viewer.classList.contains('expanded') && event.touches.length===1 ? event.touches[0] : null;
  },{passive:true});
  stage.addEventListener('touchcancel',()=>touch=null);
  stage.addEventListener('touchend',event=>{
    if(!touch)return;
    const end=event.changedTouches[0],dx=touch.clientX-end.clientX,dy=touch.clientY-end.clientY;
    touch=null;
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.6)step(Math.sign(dx));
  },{passive:true});
})();
