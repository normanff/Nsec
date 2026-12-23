(() => {
  const lab=document.querySelector('#triagem');
  const charge=lab.querySelector('#charge');
  const value=lab.querySelector('#charge-value');
  const result=lab.querySelector('#branch-result');
  const run=lab.querySelector('#nx-run');
  const report=lab.querySelector('#nx-report');
  const device=lab.querySelector('.nx-device');
  const assemble=lab.querySelector('#nx-assemble');
  const canvas=lab.querySelector('#nx-phone');
  const ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const mobile=matchMedia('(max-width:760px), (pointer:coarse)');
  const render=ctx && ctx.roundRect ? phoneRenderer(canvas,ctx) : null;
  let angle=.87, target=angle, parted=true, drag=null;
  let visible=false, frame=0, previous=0, until=0, scan=null, task;
  let phase=0, first=true, spin=null;

  // A scan is interruptible. Changing charge cancels the previous report.
  function status(text){
    if(result.textContent!==text)result.textContent=text;
  }
  function stopTest(){
    clearTimeout(task);
    if(spin!==null){
      const rotation=2*Math.PI*smooth(0,1,(performance.now()-spin)/duration());
      angle+=rotation>Math.PI?rotation-2*Math.PI:rotation;
    }
    spin=null;
    run.removeAttribute('aria-busy');
  }
  function update(){
    stopTest();
    report.hidden=true;
    const next=charge.valueAsNumber<25?'low':'high';
    value.value=charge.value+'%';
    lab.style.setProperty('--charge',value.value);
    charge.setAttribute('aria-valuetext',value.value);
    status(next==='low'?'Teste de bateria':'Teste de espaço livre');
    if(lab.dataset.branch!==next){
      lab.dataset.branch=next;
      target+=next==='low' ? .26 : -.26;
      startScan();
    }else wake();
  }
  function startScan(){
    if(visible && !reduced.matches)scan=performance.now();
    wake();
  }
  function runTest(){
    if(run.hasAttribute('aria-busy'))return;
    const low=lab.dataset.branch==='low';
    const startY=window.scrollY;
    run.setAttribute('aria-busy','true');
    status(low?'Verificando bateria…':'Verificando espaço…');
    if(!reduced.matches)spin=performance.now();
    startScan();
    task=setTimeout(()=>{
      stopTest();
      status(low?'Carga de '+value.value+' verificada.':'Espaço livre verificado.');
      report.querySelector('h3').textContent=low?'Bateria com '+value.value+' de carga':'32 GB livres de 128 GB';
      report.querySelector('.nx-reading').textContent=low
        ? 'A carga ficou abaixo de 25%, então a triagem priorizou a bateria. Esse percentual mostra quanto resta de carga. Ele sozinho não revela o desgaste da bateria.'
        : 'A partir de 25% de carga, a triagem verifica o armazenamento. Neste exemplo, os arquivos e aplicativos ocupam 96 GB dos 128 GB disponíveis.';
      report.querySelector('.nx-next').textContent=low
        ? 'Conecte o carregador e observe se o percentual sobe. Para simular o próximo teste, ajuste a carga para 25% ou mais.'
        : 'No Android, abra Armazenamento nas configurações e compare o espaço disponível com o tamanho do arquivo ou aplicativo que deseja instalar.';
      report.hidden=false;
      const rect=report.getBoundingClientRect();
      if(window.scrollY===startY && rect.top>0 && rect.top<innerHeight+130 &&
        rect.bottom>innerHeight && rect.height<innerHeight-120 && document.hasFocus()){
        report.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'});
      }
    },reduced.matches || !render ? 0 : duration());
  }
  const duration=()=>mobile.matches ? 1150 : 1420;
  // One reversible timeline keeps the parts in order even on rapid taps.
  let travel=1, velocity=0, inertia=0;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const smooth=(a,b,x)=>{
    const u=clamp((x-a)/(b-a),0,1);
    return u*u*(3-2*u);
  };
  function tick(now){
    frame=0;
    if(!visible || document.hidden)return;
    const still=reduced.matches;
    const elapsed=previous ? now-previous : 0;
    const dt=clamp(elapsed,0,48);
    const goal=Number(parted);
    const moving=travel!==goal || Math.abs(target-angle)>.0005 || Math.abs(inertia)>.00004;
    const idle=!moving && !drag && scan===null && spin===null;
    if(idle && previous && elapsed<(mobile.matches?44:32) && !still){
      frame=requestAnimationFrame(tick);
      return;
    }
    previous=now;
    const progress=scan===null || still ? 1 : clamp((now-scan)/duration(),0,1);
    if(progress===1)scan=null;
    const burst=scan===null?0:Math.sin(progress*Math.PI);
    if(still){
      travel=goal;velocity=inertia=0;angle=target;
    }else{
      phase+=dt*.001;
      if(travel!==goal){
        const direction=parted?1:-1;
        velocity+=(direction-velocity)*(1-Math.exp(-dt/48));
        travel=clamp(travel+velocity*dt/(mobile.matches?1040:1300),0,1);
        if(travel===goal)velocity=0;
      }
      if(!drag && inertia){
        const decay=Math.exp(-dt/165);
        target+=165*inertia*(1-decay);
        inertia=Math.abs(inertia)>.00004 ? inertia*decay : 0;
      }
      angle+=(target-angle)*(1-Math.exp(-dt/(drag?22:98)));
    }
    const t=spin===null || still ? 0 : smooth(0,1,(now-spin)/duration());
    const rotation=Math.PI*2*t;
    render.paint({angle:angle+rotation,travel,charge:charge.valueAsNumber,phase,progress,burst});
    if(!still && (!idle || now<until))frame=requestAnimationFrame(tick);
  }
  function wake(){
    if(!render || !visible || document.hidden)return;
    until=performance.now()+4400;
    if(!frame){
      previous=0;
      frame=requestAnimationFrame(tick);
    }
  }
  function setVisible(inView){
    visible=inView;
    if(!visible || document.hidden){
      cancelAnimationFrame(frame);frame=0;scan=spin=drag=null;inertia=0;
      return;
    }
    render.resize();
    previous=0;
    if(first && !reduced.matches){
      travel=0;angle=target-.7;
    }
    first=false;
    wake();
  }
  function toggleLayers(){
    parted=!parted;
    assemble.querySelector('span').textContent=parted?'Montar celular':'Separar camadas';
    inertia=0;
    wake();
  }
  charge.addEventListener('input',update);
  run.onclick=runTest;
  charge.disabled=false;
  run.hidden=false;
  update();
  if(!render)return;
  device.hidden=false;
  assemble.onclick=toggleLayers;
  for(const button of device.querySelectorAll('[data-turn]')){
    button.onclick=()=>{inertia=0;target+=Number(button.dataset.turn)*Math.PI/4;wake()};
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    target=angle;inertia=0;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:angle,moved:false,time:e.timeStamp,width:canvas.clientWidth};
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved && Math.hypot(dx,e.clientY-drag.y)<=6)return;
    drag.moved=true;
    const next=drag.start+dx*2*Math.PI/drag.width;
    const elapsed=Math.max(4,e.timeStamp-drag.time);
    inertia=clamp(.55*inertia+.45*(next-target)/elapsed,-.006,.006);
    drag.time=e.timeStamp;
    target=next;
    wake();
  });
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.moved)toggleLayers();
    if(e.timeStamp-drag.time>70)inertia=0;
    drag=null;
  });
  canvas.addEventListener('lostpointercapture',e=>{
    if(drag?.id===e.pointerId){drag=null;inertia=0}
  });
  reduced.addEventListener('change',()=>{scan=spin=null;wake()});
  document.addEventListener('visibilitychange',()=>setVisible(visible));
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting)).observe(canvas);
  }else setVisible(true);
  const resize=()=>{if(visible){render.resize();previous=0;wake()}};
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize',resize);

  // Draw the phone in local coordinates, then project each layer at its own height.
  function phoneRenderer(canvas, ctx) {
    const {sin,cos,PI}=Math;
    const tau=2*PI;
    const dial=new Path2D('M-5 -15h12l-6 11h9L-5 15l4-12h-10Z');
    const metal=['#4d505a','#f4efee','#565663','#191a21','#7b818a','#25262e','#88868c','#343840','#e9e3de','#353844'];
    function gradient(c,colors,x=-110,y=-180,x2=110,y2=140){
      const g=c.createLinearGradient(x,y,x2,y2);
      colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
      return g;
    }
    function box(c,x,y,w,h,r,fill,line,weight=1){
      c.beginPath();
      c.roundRect(x,y,w,h,r);
      if(fill){c.fillStyle=fill;c.fill()}
      if(line){c.strokeStyle=line;c.lineWidth=weight;c.stroke()}
    }
    function ring(c,x,y,r,color,width=1,start=0,end=tau){
      c.beginPath();
      c.arc(x,y,r,start,end);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    // Reuse a small number of soft lights instead of rasterizing gradients per frame.
    const lights=new Map();
    function glow(c,x,y,r,color){
      let sprite=lights.get(color);
      if(!sprite){
        sprite=document.createElement('canvas');
        sprite.width=sprite.height=160;
        const brush=sprite.getContext('2d');
        const g=brush.createRadialGradient(80,80,0,80,80,80);
        g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
        brush.fillStyle=g;brush.fillRect(0,0,160,160);
        lights.set(color,sprite);
      }
      c.drawImage(sprite,x-r,y-r,r*2,r*2);
    }
    function texture(paint,w=240,h=450){
      const surface=document.createElement('canvas');
      const resolution=mobile.matches && innerWidth<500 ? 1.5 : 2;
      surface.width=w*resolution;surface.height=h*resolution;
      const c=surface.getContext('2d');
      c.setTransform(resolution,0,0,resolution,surface.width/2,surface.height/2);
      paint(c);
      return surface;
    }
    const screw=texture(c=>{
      ring(c,0,0,3.5,'#08090b',2);
      ring(c,0,0,2.9,'#b1b2bf',1.8);
      box(c,-2.4,-.55,4.8,1.1,0,'#0a0c10');
      box(c,-.55,-2.4,1.1,4.8,0,'#0a0c10');
    },12,12);
    const mounts=[[-88,-175],[88,-175],[-88,175],[88,175]];
    function lens(c,x,y,r){
      const rim=gradient(c,metal,x-r,y-r,x+r,y+r);
      ring(c,x,y,r+1,'#090a0c',6);
      ring(c,x,y,r,rim,3);
      ring(c,x,y,r-3,'#46434c',1.4);
      const glass=c.createRadialGradient(x-2,y-3,0,x,y,r-4);
      for(const [i,tone] of ['#050611','#111729','#263654','#0c0c16','#475471','#0c0f18'].entries())glass.addColorStop(i/5,tone);
      c.beginPath();c.arc(x,y,r-4,0,tau);c.fillStyle=glass;c.fill();
      ring(c,x,y,r-6,'#adc5ea',1.4,3.45,4.84);
      ring(c,x,y,r-8,'#8384ce',1,.4,1.4);
      glow(c,x-4,y-4,5,'#a5d8ff');
      box(c,x-5,y-5,2.5,2.5,1.2,'white');
    }
    const shell=texture(c=>{
      box(c,-110,-218,220,436,34,gradient(c,metal),'#e9e5eb',1.3);
      box(c,-107,-215,214,430,32,gradient(c,['#373946','#101118','#494c58']),'#000',2);
      box(c,-101,-209,202,418,26,'#13141a','#87868e',1.4);
      box(c,-96,-205,192,410,24,'#0b0b10','#494951');
      for(let i=0;i<22;i++)box(c,-69+i*6.5,175,3.6,13,1,'#d59a5e');
      box(c,-74,-190,145,78,12,'#24242e','#57585f');
      lens(c,-44,-150,20);lens(c,3,-149,17);lens(c,45,-149,14);
      for(const side of [-1,1]){
        for(let k=-3;k<=3;k++)box(c,side*95-2,k*41,4,20,1,'#575765');
        for(const y of [-181,-100,110,181])c.drawImage(screw,side*97-6,y-6,12,12);
      }
      for(const [x,y] of mounts)ring(c,x,y,4,'#a9988a',2.5);
    });
    const coil=texture(c=>{
      // Induction coil, graphite backing and contact pads.
      box(c,-89,-97,178,241,13,gradient(c,['#2d2f35','#121218','#292a30']),'#42444b');
      for(let i=-81;i<88;i+=5)box(c,i,-89,1,225,0,'#ffffff08');
      const copper=gradient(c,['#623424','#f3b576','#804030','#b86842','#51251f'],-80,-35,90,105);
      for(let i=0;i<18;i++)ring(c,0,23,40+i*2.3,copper,1.7);
      ring(c,0,23,81,'#60616a',1.8);
      box(c,19,93,25,74,3,'#9e512c');
      for(let i=0;i<5;i++)box(c,22+4*i,99,1.4,63,0,'#f4b668');
    });
    function chip(c,x,y,w,h){
      const pins=gradient(c,['#ffe4b3','#aa7c48','#ffdf9b'],x,y,x+w,y+h);
      for(let i=3;i<h-2;i+=3.4)for(const p of [x-4,x+w])box(c,p,y+i,4,1.7,0,pins);
      for(let i=3;i<w-2;i+=3.4)for(const p of [y-4,y+h])box(c,x+i,p,1.7,4,0,pins);
      box(c,x-1,y+1,w+2,h+2,3,'#000');
      box(c,x,y,w,h,3,gradient(c,['#414651','#101217','#23252e'],x,y,x+w,y+h),'#888995');
      box(c,x+3,y+3,w-6,h-6,1,null,'#ffffff18');
      box(c,x+6,y+6,2.6,2.6,1.3,'#c9c7bd');
      for(let j=0;j<3;j++)box(c,x+w*.24,y+h*.59+j*3,w*(.4-j*.06),1,0,'#ffffff45');
    }
    const board=texture(c=>{
      box(c,-103,-209,206,418,29,gradient(c,['#253b3e','#111d23','#283038']),'#818894');
      const traces=gradient(c,['#bd905e','#715442','#b08763']);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        c.strokeStyle=traces;c.lineWidth=.75;
        for(let i=0;i<16;i++){
          const x=43+i*3.45;
          c.beginPath();c.moveTo(x,-170+i*3);c.lineTo(x,-62+i*2);
          c.lineTo(x-22,-40+i*2);c.lineTo(x-22,47);c.lineTo(x,69);c.lineTo(x,166-i*2);c.stroke();
          ring(c,x,166-i*2,1.25,'#d2a584',1.1);
        }
        for(let j=0;j<29;j++){
          const y=-154+j*11;
          box(c,90,y,7,6,1,'#060812','#c0bbb0',.6);
          box(c,90,y,2,6,0,'#aba69d');
          box(c,95,y,2,6,0,'#aaa69d');
        }
        for(let j=0;j<20;j++)box(c,4+j*3.6,-195,2,9,0,'#c69464');
        c.restore();
      }
      chip(c,-74,-173,64,49);
      chip(c,4,-172,34,32);
      chip(c,-74,-110,27,54);
      chip(c,-35,-110,32,54);
      chip(c,10,-106,66,56);
      chip(c,-76,148,41,34);
      chip(c,42,148,33,34);
      for(let row=0;row<4;row++)for(let i=0;i<6;i++){
        const x=46+i*6,y=-172+row*15;
        box(c,x,y,4,10,1,'#3f3129','#92887a',.7);
        box(c,x,y,4,2,0,'#ccc7b8');box(c,x,y+8,4,2,0,'#ccc7b8');
      }
      for(let i=0;i<23;i++){
        box(c,-76+i*6.7,-39,4,9,1,'#c1a67d');
        box(c,-76+i*6.7,128,4,11,1,'#65675e');
      }
      box(c,-79,-19,158,141,6,'#10151a','#66666c');
      for(let j=0;j<10;j++)box(c,-72,-13+j*13,144,6,1,'#25272d');
      box(c,-25,148,50,56,4,'#0a0a11','#727783');
      box(c,-21,178,42,28,2,gradient(c,metal,-19,177,19,212),'#e6e7ee');
      for(let i=0;i<14;i++)box(c,-19+i*2.8,154,1.8,21,0,'#dbac68');
      for(const [x,y] of mounts)ring(c,x,y,4,'#ddba88',2);
    });
    const cell=texture(c=>{
      box(c,-80,-70,160,140,7,gradient(c,metal,-76,-65,80,66),'#fff8f4');
      box(c,-77,-68,154,136,6,gradient(c,['#444951','#181920','#34343e'],-80,-65,80,65),'#090910');
      for(let i=-59;i<63;i+=2.8)box(c,-72,i,144,.8,0,'#aeafc119');
      for(const x of [-70,65])box(c,x,-63,5,126,1,'#111019');
      for(let i=0;i<21;i++)box(c,-28+i*2.7,37,1+i%3*.44,11,0,'#f1e6dd95');
      c.fillStyle='#e5e6e9';c.font='600 10px system-ui';c.textAlign='center';
      c.fillText('Li-ion',0,28);
      box(c,-54,-61,108,4,1,'#777783');
    },168,148);
    // The milled carrier has an open center so the battery remains visible.
    const carrier=texture(c=>{
      const rim=gradient(c,metal);
      box(c,-107,-215,214,430,32,null,rim,5);
      box(c,-101,-209,202,418,27,null,'#7f838b',1.5);
      for(const side of [-1,1]){
        box(c,side*99-3,-120,6,240,2,'#41444d','#a7a9ac');
        for(const y of [-166,-92,0,92,166])c.drawImage(screw,side*98-6,y-6,12,12);
      }
      for(const y of [-190,190]){
        box(c,-96,y-9,192,18,6,rim,'#d7d7dc');
        box(c,-50,y-6,100,12,4,'#131519');
        for(let i=-7;i<=7;i++)box(c,i*6-1,y-4,2,8,1,'#636671');
      }
    });
    const cover=texture(c=>{
      box(c,-110,-218,220,436,34,gradient(c,['#e0efff20','#ffffff02','#b7dcef0e']),'#e7efffbf',1.5);
      box(c,-107,-215,214,430,32,null,'#879aaa70');
      box(c,-17,-211,34,3,1.5,'#040508','#88898c');
      for(const side of [-1,1])for(let i=0;i<3;i++){
        box(c,side*102-1,73+i*8,2,5,1,'#d7f4ffbd');
      }
    });
    const glass=texture(c=>{
      box(c,-110,-218,220,436,34,gradient(c,['#9497a65a','#090b14bd','#090b14da','#40415180']),'#e4e2e9',1.4);
      box(c,-104,-212,208,424,30,null,'#080a11',6);
      box(c,-100,-208,200,416,26,null,'#fcfcff5a');
      box(c,-24,-203,48,11,6,'#050609','#767681');
      ring(c,16,-197,2,'#505873',2);
      box(c,-32,196,64,3,2,'#dedee9');
      for(let i=0;i<5;i++)box(c,60+i*4,-186-i*1.7,2.5,3+i*1.7,1,'#ffffffb5');
      for(let i=0;i<3;i++)box(c,-75+i*7,-188,4,4,2,'#ffffffa8');
      c.fillStyle='#f0edef';
      c.fill(new Path2D('M-13 -119v-25h6l14 15v-15h6v25H7l-14-15v15Z'));
      for(let i=0;i<64;i++){
        c.rotate(tau/64);
        box(c,-.75,-87,1.5,i%4?4:7,1,i%4?'#ffffff50':'#ffffffbc');
      }
    });
    function drawImage(image){ctx.drawImage(image,-120,-225,240,450)}
    function resize(){
      const ratio=Math.min(devicePixelRatio||1,mobile.matches?1.65:2);
      const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
      if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h}
    }
    function paint({angle,travel,charge,phase,progress,burst}){
      const low=charge<25;
      const color=low?'#ff635d':'#42e7db';
      // Cumulative gaps keep all seven modules aligned on reversal.
      const lens=smooth(0,.28,travel);
      const screen=smooth(.08,.43,travel);
      const frameLift=smooth(.2,.55,travel);
      const lift=smooth(.32,.69,travel);
      const release=smooth(.35,.59,travel);
      const pcb=smooth(.51,.89,travel);
      const coilLift=smooth(.72,1,travel);
      const coilGap=31*coilLift,boardGap=57*pcb,cellGap=29*lift;
      const frameGap=33*frameLift,panelGap=32*screen,coverGap=34*lens;
      const gaps=coilGap+boardGap+cellGap+frameGap+panelGap+coverGap;
      const open=gaps/216;
      const bottom=-8-gaps*.5;
      const coilZ=bottom+1+coilGap;
      const boardZ=coilZ+4+boardGap;
      const cellZ=boardZ+7+cellGap;
      const carrierZ=cellZ+1+frameGap;
      const top=carrierZ+4+panelGap;
      const coverZ=top+1+coverGap;
      const roll=.047*sin(screen*PI)**2;
      const c=cos(angle),s=sin(angle),tilt=.63-.145*open;
      const zoom=canvas.width/650*(1+.11*(1-open)+burst*.028);
      const cx=canvas.width/2,cy=canvas.height/2;
      const flat=(z=0)=>ctx.setTransform(zoom*c,zoom*s*tilt,-zoom*s,zoom*c*tilt,cx,cy-z*zoom);
      const front=(z=0)=>ctx.setTransform(zoom,0,0,zoom,cx,cy-z*zoom);
      ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
      front();
      glow(ctx,0,10,250,color+'23');
      ctx.save();ctx.translate(0,64);ctx.scale(1,.55);
      for(const r of [263,270,288]){
        ring(ctx,0,0,r,'#ffffff17',1.25);
        const start=phase*.9+r;
        ring(ctx,0,0,r,color+'95',2,start,start+.61);
        glow(ctx,cos(start+.61)*r,sin(start+.61)*r,11,color);
      }
      if(burst>0)ring(ctx,0,0,170+progress*128,color+Math.round(185*burst).toString(16).padStart(2,'0'),2);
      ctx.restore();
      // Machined rim with USB-C, speaker grille, antenna breaks and side buttons.
      flat(bottom);
      const edge=gradient(ctx,metal,-110*c-105*s,110*s-105*c,110*c+105*s,-110*s+105*c);
      for(let j=14;j>=0;j-=2){
        flat(bottom-j);
        box(ctx,-110,-218,220,436,34,edge,j===14?'#898a92':null);
      }
      if(c>.02){
        ctx.setTransform(zoom*c,zoom*s*tilt,0,zoom,cx-s*218*zoom,cy+(c*218*tilt-bottom)*zoom);
        box(ctx,-19,3,38,9,4,'#08080e','#b9baca');
        box(ctx,-13,7,26,2,1,'#787887');
        for(const side of [-1,1]){
          for(let i=0;i<6;i++)box(ctx,(34+i*7)*side-2,5,4,5,2,'#0d0e12');
          box(ctx,side*73,0,2,14,0,'#171820');
        }
      }
      if(Math.abs(s)>.02){
        const side=Math.sign(s);
        ctx.setTransform(-zoom*s,zoom*c*tilt,0,zoom,cx+side*c*110*zoom,cy+(Math.abs(s)*110*tilt-bottom)*zoom);
        for(const y of [-152,153])box(ctx,y,0,3,14,0,'#171820');
        for(const [y,len] of side>0?[[-126,65],[-43,33]]:[[-68,55]]){
          box(ctx,y,3,len,9,3,'#070910','#a7a8b1');
          box(ctx,y+2,4,len-4,6,2,gradient(ctx,['#eee','#484952','#a6a7b2'],y,4,y+len,9));
        }
      }
      if(screen>0)drawInternals();
      function drawInternals(){
        flat(bottom);drawImage(shell);
        // Contact shadows shorten as the modules settle onto their mounts.
        box(ctx,-101,-207,202,414,29,'rgba(2,3,6,'+(.48-.41*pcb)+')');
        if(pcb>0){
          front();
          for(const [x,y] of mounts){
            const px=c*x-s*y,py=(s*x+c*y)*tilt;
            ctx.fillStyle=color+'91';
            for(let z=bottom;z<boardZ;z+=8)ctx.fillRect(px,py-z,1.3,3);
            glow(ctx,px,py-bottom-(boardZ-bottom)*((phase*.75+(x+y)*.1+40)%1),9,color);
          }
        }
        flat(coilZ);drawImage(coil);
        flat(boardZ-4);
        box(ctx,-103,-209,206,418,29,'#272832',color,1.3);
        flat(boardZ);drawImage(board);
        const pulse=.65+.25*sin(phase*4);
        if(!low){
          glow(ctx,43,-78,64,color+'93');
          box(ctx,9,-107,68,58,4,color+'36',color,2.4);
          for(let j=-1;j<=1;j++)box(ctx,29,-85+j*7,28,3,1,'#c1ffff');
        }
        for(const side of [-1,1])for(let i=0;i<3;i++){
          const px=side*(82+i*3),ey=-166+i*12,y=low?100:-66;
          ctx.beginPath();ctx.moveTo(px,ey);ctx.lineTo(px,y-15);ctx.lineTo(px-side*15,y);
          ctx.strokeStyle=color+'98';ctx.lineWidth=1.1;ctx.stroke();
          glow(ctx,px,ey+((phase*.8+i*.3)%1)*(y-15-ey),9,color);
        }
        box(ctx,-80,-19,160,141,7,'rgba(0,0,0,'+(.7-.47*lift)+')');
        for(const [x,y] of mounts){
          front(boardZ);
          const px=c*x-s*y,py=(s*x+c*y)*tilt,h=release*20;
          if(h>1){
            ctx.fillStyle='#8b8a92';ctx.fillRect(px-1.65,py-h,3.3,h);
            ctx.fillStyle='#24252a';
            for(let k=1;k<h;k+=3)ctx.fillRect(px-2,py-k,4,1);
          }
          flat(boardZ+h);ctx.translate(x,y);ctx.rotate(release*tau*1.5);
          ctx.drawImage(screw,-7,-7,14,14);
        }
        // Battery side wall, foil pack and the folded flat flex connector.
        flat(cellZ-6);box(ctx,-80,-19,160,140,7,'#090a0e','#85828c');
        flat(cellZ-3);box(ctx,-80,-19,160,140,7,'#4d4d54','#0c0c0d');
        flat(cellZ);ctx.drawImage(cell,-84,-23,168,148);
        if(low){
          ctx.globalAlpha=pulse;
          glow(ctx,0,48,97,color+'ad');
          box(ctx,-79,-18,158,139,7,color+'28',color,3);
          ctx.globalAlpha=1;
        }
        ctx.translate(0,42);
        ctx.fillStyle=low?'#fff0ec':'#aeafb5';ctx.fill(dial);
        flat(cellZ);
        box(ctx,27,-36,26,23,2,'#bd692d','#e19d5b');
        for(let i=0;i<6;i++)box(ctx,29+i*4,-35,1.4,21,0,'#ffe29a');
        box(ctx,25,-42,30,8,1,'#201914','#dca065');
        flat(carrierZ);drawImage(carrier);
      }
      // The display tilts briefly during release and darkens as it seals.
      function panel(offset){
        ctx.setTransform(zoom*c,zoom*s*tilt,-zoom*s*cos(roll),
          zoom*(c*tilt*cos(roll)+Math.sqrt(1-tilt*tilt)*sin(roll)),cx,cy-(top-offset)*zoom);
      }
      ctx.globalAlpha=1-.86*screen;
      panel(4);box(ctx,-110,-218,220,436,34,'#080911',color,1.8);
      panel(2);box(ctx,-110,-218,220,436,34,'#25252f','#c2c0c6');
      ctx.globalAlpha=1;
      panel(0);
      drawImage(glass);
      glow(ctx,0,0,108,color+'55');
      ring(ctx,0,0,71,'#ffffff2f',7);
      ctx.lineCap='round';
      ring(ctx,0,0,71,color,7,-PI/2,-PI/2+tau*charge/100);
      const head=tau*charge/100-PI/2;
      glow(ctx,cos(head)*71,sin(head)*71,15,color);
      ctx.fillStyle='#fff';ctx.font='bold 40px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(charge+'%',0,0);
      for(let j=-17;j<=17;j++){
        const length=4+Math.abs(cos(j*.66+phase*4)*sin(phase*3+j*.12))*30;
        ctx.fillStyle=color;ctx.fillRect(4*j,145-length*.5,2.4,length);
      }
      flat(coverZ);drawImage(cover);
      const reflection=115*sin(angle+.5)+140*screen-180;
      box(ctx,-104,-211,208,422,30,gradient(ctx,['#ffffff00','#ffffff04','#ffffff20','#ffffff07','#ffffff00'],0,reflection-115,85,reflection+60));
      if(burst>0){
        const py=-211+422*progress;
        ctx.globalAlpha=burst;
        const scan=gradient(ctx,[color+'00',color+'bb'],-100,py-45,-100,py);
        box(ctx,-120,py-45,240,45,0,scan);
        box(ctx,-131,py-1,262,2,1,'#fff');
        for(const j of [-1,1])glow(ctx,j*123,py,24,color);
        ctx.globalAlpha=1;
      }
    }
    return {paint,resize};
  }
})();
