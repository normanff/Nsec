(() => {
  const lab=document.querySelector('#triagem');
  const charge=lab.querySelector('#charge');
  const value=lab.querySelector('#charge-value');
  const result=lab.querySelector('#branch-result');
  const run=lab.querySelector('#nx-run');
  const device=lab.querySelector('.nx-device');
  const assemble=lab.querySelector('#nx-assemble');
  const canvas=lab.querySelector('#nx-phone');
  const ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const mobile=matchMedia('(max-width:760px), (pointer:coarse)');
  const render=ctx && ctx.roundRect ? phoneRenderer(canvas,ctx) : null;
  let angle=.87, target=angle, spread=1, parted=true, drag=null;
  let visible=false, frame=0, previous=0, until=0, scan=null, task;
  let phase=0, first=true, spin=null;

  // A scan is interruptible. Changing charge cancels the previous report.
  function status(text){
    if(result.textContent!==text)result.textContent=text;
  }
  function stopTest(){
    clearTimeout(task);
    spin=null;
    run.removeAttribute('aria-busy');
  }
  function update(){
    stopTest();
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
    run.setAttribute('aria-busy','true');
    status(low?'Verificando bateria…':'Verificando espaço…');
    if(!reduced.matches)spin=performance.now();
    startScan();
    task=setTimeout(()=>{
      stopTest();
      status(low?'Carga de '+value.value+' verificada.':'Espaço livre verificado.');
    },reduced.matches || !render ? 0 : duration());
  }
  const duration=()=>mobile.matches ? 1150 : 1420;
  function tick(now){
    frame=0;
    if(!visible || document.hidden)return;
    const dt=Math.min(60,Math.max(0,now-previous));
    const still=reduced.matches;
    const progress=scan===null || still?1:Math.max(0,Math.min(1,(now-scan)/duration()));
    if(progress===1)scan=null;
    const burst=scan===null?0:Math.sin(progress*Math.PI);
    const moving=Math.abs(target-angle)>.001 || Math.abs(Number(parted)-spread)>.001;
    const idle=!moving && !drag && scan===null && spin===null;
    if(dt>= (idle ? 38 : 14) || still || previous===0){
      previous=now;
      phase+=still?0:dt*.001;
      const rate=still ? 1 : 1-Math.exp(-dt/(drag?32:115));
      angle+=(target-angle)*rate;
      spread+=(Number(parted)-spread)*rate;
      const t=spin===null || still ? 0 : Math.min(1,Math.max(0,(now-spin)/duration()));
      const rotation=Math.PI*2*t*t*(3-2*t);
      render.paint({angle:angle+rotation,spread,charge:charge.valueAsNumber,phase,progress,burst});
    }
    if(!still && (!idle || now<until))frame=requestAnimationFrame(tick);
  }
  function wake(){
    if(!render || !visible || document.hidden)return;
    until=performance.now()+4400;
    if(!frame)frame=requestAnimationFrame(tick);
  }
  function setVisible(inView){
    visible=inView;
    if(!visible || document.hidden){
      cancelAnimationFrame(frame);frame=0;scan=null;drag=null;
      return;
    }
    render.resize();
    previous=0;
    if(first && !reduced.matches){
      spread=0;angle=target-1.35;
      first=false;startScan();
    }else{first=false;wake()}
  }
  function toggleLayers(){
    parted=!parted;
    assemble.querySelector('span').textContent=parted?'Montar celular':'Separar camadas';
    startScan();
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
    button.onclick=()=>{target+=Number(button.dataset.turn)*Math.PI/4;wake()};
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    target=angle;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:angle,moved:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(Math.hypot(dx,e.clientY-drag.y)>6)drag.moved=true;
    target=drag.start+dx*2*Math.PI/canvas.clientWidth;
    wake();
  });
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id===e.pointerId && !drag.moved)toggleLayers();
    drag=null;
  });
  canvas.addEventListener('lostpointercapture',()=>drag=null);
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
    const compact=matchMedia('(max-width:760px), (pointer:coarse)');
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
    function glow(c,x,y,r,color){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      c.fillStyle=g;
      c.fillRect(x-r,y-r,r*2,r*2);
    }
    // Static textures are rendered once. The scanner and readout stay live.
    function texture(paint){
      const surface=document.createElement('canvas');
      surface.width=480;surface.height=900;
      const c=surface.getContext('2d');
      c.setTransform(2,0,0,2,240,450);
      paint(c);
      return surface;
    }
    function bolt(c,x,y){
      ring(c,x,y,3,'#777986',2);
      box(c,x-2,y-.6,4,1.2,0,'#161820');
    }
    const shell=texture(c=>{
      box(c,-110,-218,220,436,34,gradient(c,metal),'#ebecfa',1.4);
      box(c,-106,-214,212,428,31,gradient(c,['#373946','#101118','#515260']),'#000',2);
      box(c,-92,-199,184,398,21,'#101016','#7b7f88',1.4);
      for(let i=-8;i<=8;i++)ring(c,0,10,63+i*2,'#ae72676e',1);
      for(const x of [-98,98])for(const y of [-176,-94,0,94,176])bolt(c,x,y);
      for(let k=0;k<3;k++){
        const x=-53+k*53;
        ring(c,x,-164,19,'#9ca2ad',5);
        ring(c,x,-164,11,'#44495f',5);
        glow(c,x-3,-168,10,'#808fa0');
      }
      for(let k=0;k<13;k++)box(c,-51+k*8,178,4,14,2,'#635c54');
    });
    const board=texture(c=>{
      box(c,-103,-209,206,418,29,gradient(c,['#363e45','#101218','#252931']),'#bbbabd');
      c.strokeStyle='#7d8d9375';
      c.lineWidth=1.2;
      for(const side of [-1,1]){
        c.save();c.scale(side,1);
        for(let i=0;i<12;i++){
          const x=52+i*4;
          c.beginPath();c.moveTo(x,-167+i*3);c.lineTo(x,-72+i*2);
          c.lineTo(x-22,-50+i*2);c.lineTo(x-22,37);c.lineTo(x,59);c.lineTo(x,164-i*2);c.stroke();
          ring(c,x,164-i*2,1.6,'#d2a584',1.3);
        }
        for(let j=0;j<18;j++){
          const y=-164+j*19;
          box(c,87,y,8,10,1,'#111319','#c8bfb8',.65);
          box(c,88,y,6,2,0,'#878688');
        }
        for(let j=0;j<13;j++)box(c,9+j*5,-195,3,12,0,'#c69464');
        c.restore();
      }
      for(const [x,y,d] of [[-69,-166,66],[9,-166,63],[-75,-84,41],[6,-81,72],[-72,149,42],[43,150,31]]){
        for(let i=4;i<d-2;i+=5){
          for(const p of [x-5,x+d])box(c,p,y+i,5,2,0,'#c9ad9c');
          for(const p of [y-5,y+d])box(c,x+i,p,2,5,0,'#c9ad9c');
        }
        box(c,x,y,d,d,4,gradient(c,['#535661','#161720'],x,y,x+d,y+d),'#888897');
        box(c,x+5,y+5,d-10,d-10,2,'#15171c','#000');
        box(c,x+11,y+11,4,4,2,'#96979a');
      }
      box(c,-78,10,156,123,8,gradient(c,['#737581','#282932','#121316']),'#b0a2a3');
      for(let i=0;i<25;i++)box(c,-73,15+i*4.7,146,1,0,'#67677247');
      box(c,-26,148,52,56,4,'#0a0a11','#727783');
      box(c,-21,182,42,24,2,'#b8bec6','#e6e7ee');
      for(const x of [-89,89])for(const y of [-182,179])bolt(c,x,y);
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
      for(let i=0;i<64;i++){
        c.rotate(tau/64);
        box(c,-.75,-87,1.5,i%4?4:7,1,i%4?'#ffffff50':'#ffffffbc');
      }
    });
    function drawImage(image){ctx.drawImage(image,-120,-225,240,450)}
    function resize(){
      const ratio=Math.min(devicePixelRatio||1,compact.matches?1.65:2);
      canvas.width=Math.round(canvas.clientWidth*ratio);
      canvas.height=Math.round(canvas.clientHeight*ratio);
    }
    function paint({angle,spread,charge,phase,progress,burst}){
      const low=charge<25;
      const color=low?'#ff635d':'#42e7db';
      const c=cos(angle),s=sin(angle),tilt=.558+.075*(1-spread);
      const depth=12+spread*83;
      const zoom=canvas.width/650*(1+burst*.055);
      const flat=(z=0)=>ctx.setTransform(zoom*c,zoom*s*tilt,-zoom*s,zoom*c*tilt,canvas.width/2,canvas.height/2-z*zoom);
      ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.setTransform(zoom,0,0,zoom,canvas.width/2,canvas.height/2);
      glow(ctx,0,10,250,color+'23');
      ctx.save();ctx.translate(0,64);ctx.scale(1,.55);
      for(const r of [263,270,296]){
        ring(ctx,0,0,r,'#ffffff17',1.25);
        const start=phase*.9+r;
        ring(ctx,0,0,r,color+'95',2,start,start+.61);
        glow(ctx,cos(start+.61)*r,sin(start+.61)*r,11,color);
      }
      if(burst>0)ring(ctx,0,0,190+progress*144,color+Math.round(185*burst).toString(16).padStart(2,'0'),2);
      ctx.restore();
      // The chassis, PCB and glass share the same orthographic projection.
      flat(-depth-13);
      const edge=gradient(ctx,metal,-80,190,80,-190);
      for(let j=14;j>0;j-=2){
        flat(-depth-j);
        box(ctx,-110,-218,220,436,34,edge,j===14?'#898a92':null);
      }
      flat(-depth);drawImage(shell);
      if(s>0){
        ctx.save();
        ctx.setTransform(zoom*c,zoom*s*tilt,0,zoom,canvas.width/2-s*216*zoom,canvas.height/2+(c*216*tilt+depth)*zoom);
        box(ctx,-19,3,38,9,4,'#09090e','#9696a1');
        for(const side of [-1,1])for(let i=0;i<6;i++)box(ctx,(35+i*7)*side,4,4,6,2,'#0d0e12');
        ctx.restore();
      }
      ctx.setTransform(zoom,0,0,zoom,canvas.width/2,canvas.height/2);
      for(const x of [-83,83])for(const y of [-180,180]){
        const px=c*x-s*y,py=(s*x+c*y)*tilt;
        ctx.fillStyle=color+'93';
        for(let i=0;i<depth*2;i+=8)ctx.fillRect(px,py-depth+i,1.2,3);
        glow(ctx,px,py+depth-2*depth*((phase*.75+(x+y)*.1+40)%1),11,color);
      }
      flat(-5);
      box(ctx,-103,-209,206,418,29,'#32333f',color,1.7);
      flat();drawImage(board);
      const x=low?0:42,y=low?71:-45;
      const w=low?155:72,h=low?122:72;
      glow(ctx,x,y,w,color+'9d');
      box(ctx,x-w/2,y-h/2,w,h,6,color+'2e',color,2.8);
      ctx.save();ctx.translate(x,y);
      if(low){
        ctx.fillStyle='#ffdbd8';ctx.fill(dial);
      }else{
        for(let j=-1;j<=1;j++)box(ctx,-17,j*10,34,4,2,'#c1ffff');
      }
      ctx.restore();
      // Current travels across the traces and into the selected module.
      for(const side of [-1,1])for(let i=0;i<4;i++){
        const px=side*(80+i*5),ey=-174+i*17;
        ctx.beginPath();ctx.moveTo(px,ey);ctx.lineTo(px,y-22);
        ctx.lineTo(px-side*22,y);ctx.lineTo(x,y);
        ctx.strokeStyle=color+'65';ctx.lineWidth=1.6;ctx.stroke();
        glow(ctx,px,ey+((phase*.8+i*.3)%1)*(y-22-ey),9,color);
      }
      flat(depth-4);box(ctx,-110,-218,220,436,34,null,color,2.6);
      flat(depth);drawImage(glass);
      glow(ctx,0,0,100,color+'55');
      ring(ctx,0,0,71,'#ffffff2f',7);
      ctx.lineCap='round';
      ring(ctx,0,0,71,color,7,-PI/2,-PI/2+tau*charge/100);
      const head=tau*charge/100-PI/2;
      glow(ctx,cos(head)*71,sin(head)*71,15,color);
      ctx.fillStyle='#fff';ctx.font='bold 40px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(charge+'%',0,0);
      for(let j=-17;j<=17;j++){
        const length=4+Math.abs(cos(j*.66+phase*4)*sin(phase*3+j*.12))*30;
        box(ctx,4*j,145-length*.5,2.4,length,1,color);
      }
      if(burst>0){
        const py=-211+422*progress;
        ctx.globalAlpha=burst;
        const scan=gradient(ctx,[color+'00',color+'bb'],-100,py-45,-100,py);
        box(ctx,-120,py-45,240,45,0,scan);
        box(ctx,-131,py-1,262,2,1,'#fff');
        for(let j=-1;j<=1;j+=2)glow(ctx,j*123,py,24,color);
        ctx.globalAlpha=1;
      }
    }
    return {paint,resize};
  }
})();
