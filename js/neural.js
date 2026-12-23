(() => {
  const root = document.querySelector('.neural');
  if (!root) return;
  const stage = root.querySelector('.neural-stage');
  const canvas = stage.querySelector('.signals');
  const ctx = canvas.getContext('2d');
  if (!ctx) return; // The chapter links and native details still work on their own.
  const mesh = stage.querySelector('.fibers');
  const ink = mesh.getContext('2d');
  if (!ink) return;
  const nodes = [...root.querySelectorAll('.synapses button')];
  const tabs = [...root.querySelectorAll('.neural-index a')];
  const panels = [...root.querySelectorAll('.world-info')];
  const chapters = [...root.querySelectorAll('.world-chapter')];
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const {PI,sin,cos,exp,sqrt,abs,pow} = Math;
  const tau = 2*PI;
  const clamp = (x,lim) => Math.max(-lim, Math.min(x,lim));
  let seed = 124;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const gauss = (x,w) => exp(-((x/w)**2));
  const particles = [], edges = [[],[],[],[]], stars = [];
  const anchors = [
    [-.9,-.14,.45],[-.52,-.59,.47],[-.35,.1,.68],[-.02,-.31,.76],
    [.37,-.68,.44],[.86,-.15,.46],[.53,.36,.46]
  ];
  const track = [];
  let width, height, scale, midX, midY;
  let yaw=0, pitch=0, targetYaw=0, targetPitch=0, selected=-1;
  let frame=0, start=0, last=0, visible=false, dirty=true, drag=null;

  // A folded cortex, two cerebellar lobes and a tapered brainstem in object space.
  function cortex(u,v) {
    const x=sin(u), r=pow(Math.max(0,cos(u)),.85);
    const y=sin(v), z=cos(v);
    const front=gauss(x+.63,.27), rear=gauss(x-.68,.32);
    const bottom=.69-.25*front-.16*rear+.06*gauss(x,.31);
    const edge=Math.max(0,y);
    const seam=gauss(z,.085)*r;
    const a=x*14+2*sin(y*5+z*2), b=y*10+sin(6*x+z*4);
    const fold=sin(a)+.74*cos(b*1.9)+.6*sin(11*z+b)+.32*cos(a*2-b*2);
    const furrow=gauss(fold,.38);
    const depth=(1-.065*furrow-.055*seam+.014*cos(2*a+b))*r;
    return [x*1.22 + .028*y*r,
      -.24+.06*x + (y*.72 + edge*(bottom-.72))*depth,
      z*depth*(.81-.08*x*x)+.035*sin(v*3+u*4)*r];
  }
  function cerebellum(u,v) {
    const r=cos(u)*(1+.025*sin(29*u+cos(v*3)));
    return [.55+.48*cos(v)*r-.09*sin(u), .42+.29*sin(u)-.075*cos(v)*r, .54*sin(v)*r];
  }
  function stem(u,v) {
    const f=u/PI+.5, r=.063+.103*(1-f)**2+.05*gauss(f-.45,.18);
    return [.055+.28*f**1.8+cos(v)*r,.17+.76*f, sin(v)*r*1.15];
  }
  function point(x,y,z,tone,radius) {
    const p={x,y,z,tone,radius,sx:0,sy:0,depth:0};
    particles.push(p);
    return p;
  }
  function build() {
    // Filaments follow the folds, with occasional longer connections across them.
    for(const [surface,count] of [[cortex,1060],[cerebellum,235],[stem,82]]){
      for(let j=0;j<count;j++){
        let u=Math.asin(random()*2-1),v=random()*tau;
        let direction=random()*tau, prev;
        const hot=random()<.24 || surface===stem;
        for(let k=0;k<15;k++){
          const [x,y,z]=surface(u,v);
          const p=point(x,y,z,hot?1:0,.38+random()**4*1.22);
          if(prev) edges[hot?1:0].push([prev,p]);
          prev=p;
          direction+=.15*sin(u*8+v*5)+.14*(random()-.5);
          const step=surface===cortex ? .034 : .052;
          u=clamp(u+cos(direction)*step,1.57);
          v+=sin(direction)*step;
        }
      }
    }
    // Branching bundles trace the major sulci across each side.
    for(const side of [0,PI]){
      for(let j=0;j<10;j++){
        for(let strand=0;strand<5;strand++){
          let prev;
          const bias=(strand-2)*.009;
          for(let k=0;k<=42;k++){
            const f=k/42;
            const v=-1.36+f*(j%3===0?2.26:1.64)+.08*cos(j*6+3*f);
            const u=-1.08+j*.244+bias+.095*sin(6*f+j)+.045*cos(15*f+j*2+bias*22);
            const [x,y,z]=cortex(u,side===0?v:PI-v);
            const p=point(x,y,z,4,0);
            if(prev)edges[3].push([prev,p]);
            prev=p;
          }
        }
      }
    }
    for(let i=0;i<310;i++){
      const u=(random()-.5)*2.6, v=(random()-.5)*PI;
      const a=point(...cortex(u,v),2,random()*1.8+.6);
      sparksOnMesh.push(a);
      for(let k=0;k<3;k++){
        const b=point(...cortex(clamp(u+(random()-.5)*.68,1.56),v+(random()-.5)*.9),2,.6);
        edges[2].push([a,b]);
      }
    }
    for(let i=0;i<540;i++){
      const p=point((random()-.5)*3.3,(random()-.5)*2,(random()-.5)*1.9,3,.3+random());
      stars.push(p);
    }
    for(let i=0;i<anchors.length;i++){
      const a=anchors[i],b=anchors[(i+1)%anchors.length];
      const curve=[];
      for(let j=0;j<=36;j++){
        const t=j/36,f=sin(t*PI);
        curve.push(point(a[0]+(b[0]-a[0])*t+f*.08,
          a[1]+(b[1]-a[1])*t+f*(i===6?.25:-.1),
          a[2]+(b[2]-a[2])*t+f*.24,4,0));
      }
      track.push(curve);
    }
  }
  const glow=document.createElement('canvas');
  glow.width=glow.height=128;
  const g=glow.getContext('2d');
  const gradient=g.createRadialGradient(64,64,0,64,64,64);
  for (const [offset,color] of [[0,'#fff4df'],[.05,'#ffb494'],[.14,'#ff4025ba'],[.4,'#ff0b183b'],[1,'#ff002000']])gradient.addColorStop(offset,color);
  g.fillStyle=gradient;
  g.fillRect(0,0,128,128);
  const shine=(c,x,y,r)=>c.drawImage(glow,x-r,y-r,r*2,r*2);
  const line=(c,a,b)=>{c.moveTo(a.sx,a.sy);c.lineTo(b.sx,b.sy)};

  // Keep the seven touch targets distinct even when two nodes line up in depth.
  function separateTargets(){
    const points=track.map(([p])=>({x:p.sx,y:p.sy}));
    for(let pass=0;pass<5;pass++){
      for(let i=0;i<points.length;i++){
        const a=points[i];
        for(let j=0;j<i;j++){
          const b=points[j], dx=a.x-b.x, dy=a.y-b.y;
          const distance=Math.hypot(dx,dy);
          if(distance>=51)continue;
          const push=(51-distance)*.5/Math.max(distance,.001);
          a.x+=dx*push;a.y+=dy*push;
          b.x-=dx*push;b.y-=dy*push;
        }
        a.x=Math.max(23,Math.min(width-23,a.x));
        a.y=Math.max(23,Math.min(height-68,a.y));
      }
    }
    // Move the ends of each illuminated connection together with its nodes.
    const delta=points.map((p,i)=>[p.x-track[i][0].sx,p.y-track[i][0].sy]);
    track.forEach((curve,i)=>{
      const a=delta[i],b=delta[(i+1)%delta.length];
      curve.forEach((p,j)=>{
        const f=j/(curve.length-1);
        p.sx+=a[0]*(1-f)+b[0]*f;
        p.sy+=a[1]*(1-f)+b[1]*f;
      });
    });
  }

  function project(){
    const cy=cos(yaw),sy=sin(yaw),cx=cos(pitch),sx=sin(pitch);
    for(const p of particles){
      const x=p.x*cy+p.z*sy, z=p.z*cy-p.x*sy;
      p.depth=z*cx+p.y*sx;
      const zoom=scale*4.5/(4.5-p.depth);
      p.sx=midX+x*zoom;
      p.sy=midY+(p.y*cx-z*sx)*zoom;
    }
    separateTargets();
    for(const [i,node] of nodes.entries()){
      const p=track[i][0];
      node.style.transform='translate('+p.sx+'px,'+p.sy+'px)';
    }
  }

  let simplified=false;
  function paintMesh(fast){
    simplified=fast;
    project();
    ink.clearRect(0,0,width,height);
    ink.globalCompositeOperation='lighter';
    const unit=scale/232;
    for (const p of stars) {
      ink.fillStyle='#ffada260';
      ink.fillRect(p.sx,p.sy,p.radius*unit,p.radius*unit);
    }
    // Depth buckets keep front fibers crisp and the far hemisphere translucent.
    const wires=['#ff4637','#ffaea1','#ff3a29','#ff5640'];
    for(let layer=0;layer<8;layer++){
      ink.strokeStyle=wires[layer%4];
      ink.lineWidth=Math.max(.45,unit*(layer===6 ? .95 : .68));
      ink.globalAlpha=layer<4 ? .095 : layer===6 ? .47 : .34;
      ink.beginPath();
      const group=edges[layer%4];
      const stride=fast && layer%4!==2 ? 4 : 1;
      if(stride>1)ink.globalAlpha*=1.85;
      for(let i=0;i<group.length;i+=stride){
        const [a,b]=group[i];
        if((a.depth>.06)===(layer>=4))line(ink,a,b);
      }
      ink.stroke();
    }
    ink.globalAlpha=1;
    for(let i=0;i<particles.length;i+=fast?4:1){
      const p=particles[i];
      if(p.tone>2)continue;
      const far=p.depth<.1;
      const size=Math.max(.58,p.radius*unit*(far ? .78 : 1.22))*(fast ? 1.5 : 1);
      ink.fillStyle=far?'#ff564543':p.tone===0?'#ff493bc4':'#ffddd8df';
      ink.fillRect(p.sx-size/2,p.sy-size/2,size,size);
      if(!far && p.tone===2 && p.radius>1.3)shine(ink,p.sx,p.sy,size*5);
    }
    stage.classList.add('ready');
    dirty=false;
  }
  // The fibers stay on their own canvas. Only light and moving signals need
  // repainting while the camera is still.
  const compact=matchMedia('(max-width:800px), (pointer:coarse)');
  const colors=['#ff9a69','#ff6491','#cd97ff','#ffb452','#75dfff','#ff83bb','#ffe681'];
  function makeSparks(){
    return Array.from({length:88},(_,i)=>{
      const angle=i*2.399963;
      return {x:cos(angle),y:sin(angle),reach:.25+random()*.9,delay:random()*.18};
    });
  }
  let sparks;
  const sparksOnMesh=[];
  const unitInterval=x=>Math.max(0,Math.min(1,x));
  const easeOut=x=>1-(1-x)**3;
  let flight=null, runningFX=[], scrollTimer;
  let paused=false;
  const gallery=document.querySelector('dialog');
  const impactAt=.36;

  function stroke(color,thickness,alpha) {
    ctx.strokeStyle=color;
    ctx.lineWidth=thickness;
    ctx.globalAlpha=unitInterval(alpha);
    ctx.stroke();
  }
  function signal(curve,fraction,tint,strength) {
    const end=fraction*(curve.length-1);
    const n=Math.min(curve.length-2,Math.floor(end));
    const a=curve[n], b=curve[n+1], k=end-n;
    const x=a.sx+(b.sx-a.sx)*k, y=a.sy+(b.sy-a.sy)*k;
    ctx.beginPath();
    for(let j=Math.max(0,n-5);j<=n;j++)ctx.lineTo(curve[j].sx,curve[j].sy);
    ctx.lineTo(x,y);
    stroke(tint,3,.18*strength);
    stroke('#ffe5c7',1.15,.86*strength);
    ctx.globalAlpha=unitInterval(strength);
    shine(ctx,x,y,Math.min(22,scale*.135));
  }

  // A traveling bundle bends toward the destination, even between distant nodes.
  function transfer(from,to,u,tint){
    const dx=to.sx-from.sx, dy=to.sy-from.sy;
    const length=Math.max(1,Math.hypot(dx,dy));
    const bend=Math.min(length*.27,scale*.29)*(dx<0?-1:1);
    const head=unitInterval(u/impactAt)**1.45,tail=unitInterval((u-.26)/.36);
    let x=from.sx,y=from.sy;
    for(let strand=-2;strand<=2;strand++){
      ctx.beginPath();
      for(let j=0;j<=28;j++){
        const f=tail+(head-tail)*j/28;
        const curve=sin(PI*f)*(bend+strand*scale*.032*sin(tau*2*f+u*13+strand));
        const px=from.sx+dx*f+dy*curve/length,py=from.sy+dy*f-dx*curve/length;
        ctx.lineTo(px,py);
        if(!strand){x=px;y=py}
      }
      const power=1-tail;
      if(!strand){
        stroke(tint,10,power*.16);
        stroke(tint,4,power*.65);
        stroke('#fff4e2',1.8,power);
      }else stroke(tint,.95,power*.82);
    }
    ctx.globalAlpha=1-tail;
    shine(ctx,x,y,scale*.24);
  }

  function impact(to,t,tint){
    const x=to.sx,y=to.sy;
    const fade=(1-t)**2;
    const radius=scale*easeOut(t);
    ctx.globalAlpha=fade;
    shine(ctx,x,y,scale*.98);
    // Two expanding shock fronts followed by a scattering of short streaks.
    for(const offset of [0,.14]){
      const phase=t-offset;
      if(phase<0)continue;
      ctx.beginPath();
      ctx.arc(x,y,scale*(.08+easeOut(phase)*.79),0,tau);
      stroke(tint,5,fade*.15);
      stroke('#fff0dc',1.2,fade*.78);
    }
    ctx.beginPath();
    for(let i=0;i<(compact.matches?44:sparks.length);i++){
      const p=sparks[i],age=unitInterval(t-p.delay);
      if(!age)continue;
      const dist=scale*easeOut(age)*p.reach;
      const tail=dist*(.79+.19*age);
      ctx.moveTo(x+p.x*tail,y+p.y*tail);
      ctx.lineTo(x+p.x*dist,y+p.y*dist);
    }
    stroke(tint,1.3,fade);
    // The shock wave travels through the projected surface of the cortex.
    ctx.beginPath();
    const band=scale*.105;
    for(const [a,b] of edges[2]){
      const dx=a.sx-x,dy=a.sy-y;
      if(abs(sqrt(dx*dx+dy*dy)-radius*1.65)<band)line(ctx,a,b);
    }
    stroke(tint,1.5,.78*(1-t));
  }

  function draw(now,fast=false){
    if(dirty || simplified!==fast)paintMesh(fast);
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation='lighter';
    ctx.lineCap='round';
    const active=track[selected][0];
    const tint=colors[selected];
    const time=reduced.matches||paused?0:now/1000;
    const u=flight?unitInterval((now-flight.start)/flight.duration):1;
    const energy=sin(u*PI);
    ctx.globalAlpha=.87+.13*sin(time*3);
    shine(ctx,active.sx,active.sy,scale*(.44+.24*energy));
    const budget=compact.matches?32:64;
    for(let i=0;i<budget;i++){
      const p=sparksOnMesh[i];
      if(p.depth<-.1)continue;
      const intensity=.5+.5*sin(i*5.14+time*(1.8+i%4));
      ctx.globalAlpha=.12+intensity**4*.77;
      shine(ctx,p.sx,p.sy,scale*(.033+.056*intensity));
    }
    for(let i=0;i<track.length;i++){
      const curve=track[i];
      const near=i===selected||(i+1)%nodes.length===selected;
      const color=near?tint:'#ff4738';
      ctx.beginPath();
      for(const p of curve)ctx.lineTo(p.sx,p.sy);
      stroke(color,near?6:4,near ? .15 : .06);
      stroke(color,near ? 1.8 : 1.2,near ? .98 : .76);
      const phase=(time*(.4+(i%3)*.07)+i*.38)%1;
      signal(curve,phase,color,near?1:.68);
      if(near)signal(curve,(phase+.5)%1,color,.72);
    }
    if(flight){
      if(u<.62 && flight.from!==selected)transfer(track[flight.from][0],active,u,tint);
      if(u>=impactAt)impact(active,(u-impactAt)/(1-impactAt),tint);
      if(u>=1)flight=null;
    }
    ctx.globalAlpha=1;
  }

  function tick(now){
    frame=0;
    if(!visible||document.hidden||!width||!height)return;
    if(reduced.matches && flight){stopFlight();targetYaw=yaw;targetPitch=pitch}
    const elapsed=now-last;
    const ambient=!reduced.matches&&!paused&&!gallery?.open;
    const dx=targetYaw-yaw,dy=targetPitch-pitch;
    const turning=abs(dx)+abs(dy)>.002;
    if(turning){
      const step=reduced.matches || paused ? 1 : drag ? .76 : 1-exp(-Math.min(48,elapsed)/86);
      yaw+=dx*step;pitch+=dy*step;dirty=true;
    }
    const fast=turning || !!(drag && now-start<90);
    const minInterval=flight ? 15 : compact.matches ? 40 : 32;
    if(dirty || fast!==simplified || elapsed>=minInterval || !ambient){
      draw(now,fast);
      last=now;
    }
    if(ambient || turning || simplified || flight)frame=requestAnimationFrame(tick);
  }

  function wake(){
    start=performance.now();
    if(!frame && visible && !document.hidden)frame=requestAnimationFrame(tick);
  }

  function stopFlight(){
    flight=null;
    for(const animation of runningFX)animation.cancel();
    runningFX=[];
    clearTimeout(scrollTimer);
  }
  function launch(from,to){
    stopFlight();
    if(reduced.matches || paused || !visible || !stage.classList.contains('ready'))return;
    const duration=compact.matches ? 1120 : 1380;
    flight={start:performance.now(),duration,from};
    if(!stage.animate)return;
    const camera=stage.querySelector('.neural-camera');
    const point=track[to][0];
    const amount=compact.matches ? .075 : .13;
    const panX=(midX-point.sx)*amount,panY=(midY-point.sy)*amount;
    const direction=anchors[to][0]>=anchors[from][0]?1:-1;
    const ease='cubic-bezier(.16,.72,.24,1)';
    runningFX.push(camera.animate([
      {transform:'none'},
      {transform:'scale(.94) rotate('+(-direction*1.6)+'deg)',offset:.18,easing:'ease-in'},
      {transform:'translate('+panX+'px,'+panY+'px) scale('+(1+amount)+') rotate('+(direction*1.3)+'deg)',offset:impactAt,easing:ease},
      {transform:'scale(.985)',offset:.7,easing:'ease-out'},
      {transform:'none'}
    ],{duration,easing:'linear'}));
    runningFX.push(nodes[to].firstElementChild.animate([
      {transform:'scale(1)'},{transform:'scale(.8)',offset:.21},
      {transform:'scale(1.42)',offset:impactAt},{transform:'scale(.95)',offset:.6},
      {transform:'scale(1)'}
    ],{duration}));
  }

  function resize(){
    if(!visible)return;
    if(width===stage.clientWidth && height===stage.clientHeight && stage.classList.contains('ready'))return;
    width=stage.clientWidth;height=stage.clientHeight;
    if(!width||!height)return;
    for(const surface of [mesh,canvas]){
      const ratio=Math.min(devicePixelRatio||1,surface===canvas && compact.matches ? 1.5 : 2);
      surface.width=Math.round(width*ratio);surface.height=Math.round(height*ratio);
      surface.getContext('2d').setTransform(ratio,0,0,ratio,0,0);
    }
    scale=Math.min(width/2.86,(height-28)/2.25);
    midX=width*.5;midY=(height-22)*.53;
    dirty=true;wake();
  }
  function select(i,rotate=true){
    const from=selected;
    selected=i;
    root.style.setProperty('--pulse',colors[i]);
    nodes.forEach((node,j)=>node.setAttribute('aria-pressed',String(j===i)));
    tabs.forEach((tab,j)=>tab.setAttribute('aria-pressed',String(j===i)));
    panels.forEach((panel,j)=>panel.hidden=j!==i);
    if(rotate){
      if(!reduced.matches && !paused){
        targetYaw=-anchors[i][0]*.33;
        targetPitch=anchors[i][1]*.2;
      }
      if(from>=0)launch(from,i);
    }
    wake();
  }
  function activate(i){
    select(i);
    if(!chapters.length)return;
    chapters.forEach((chapter,j)=>chapter.open=i===j);
    const reveal=()=>chapters[i].scrollIntoView({block:'nearest',behavior:reduced.matches || paused ? 'instant' : 'smooth'});
    if(flight && innerWidth<=800)scrollTimer=setTimeout(reveal,flight.duration*.8);
    else reveal();
  }
  if(chapters.length){
    const cancelReveal=()=>clearTimeout(scrollTimer);
    for(const event of ['pointerdown','touchstart','wheel','keydown']){
      window.addEventListener(event,cancelReveal,{passive:true,capture:true});
    }
  }
  function keys(e,buttons,index){
    const n=buttons.length;
    const to={ArrowLeft:(index+n-1)%n,ArrowRight:(index+1)%n,Home:0,End:n-1}[e.key];
    if(!Number.isInteger(to))return;
    e.preventDefault();
    buttons[to].focus({preventScroll:true});
    activate(to);
  }
  nodes.forEach((node,i)=>{
    node.onclick=()=>activate(i);
    node.onkeydown=e=>keys(e,nodes,i);
  });
  tabs.forEach((tab,i)=>{
    tab.setAttribute('role','button');
    tab.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
      e.preventDefault();
      activate(i);
    };
    tab.onkeydown=e=>{
      if(e.key===' '){e.preventDefault();activate(i)}
      else keys(e,tabs,i);
    };
  });
  chapters.forEach((chapter,i)=>chapter.addEventListener('toggle',()=>{
    if(chapter.open && i!==selected && !chapters.every(c=>c.open))select(i);
  }));
  stage.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||!e.isPrimary||e.button!==0)return;
    stopFlight();
    drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    targetYaw=clamp(drag.yaw+2*(e.clientX-drag.x)/width,width<460 ? .45 : .68);
    targetPitch=clamp(drag.pitch-1.5*(e.clientY-drag.y)/height,.32);
    wake();
  });
  stage.addEventListener('lostpointercapture',()=>drag=null);
  stage.querySelector('[data-center]').onclick=()=>{
    stopFlight();
    targetYaw=targetPitch=0;
    wake();
  };
  const pause=stage.querySelector('[data-pause]');
  pause.onclick=()=>{
    paused=!paused;
    root.classList.toggle('paused',paused);
    pause.title=paused?'Retomar animação':'Pausar animação';
    pause.setAttribute('aria-label',pause.title);
    stopFlight();
    targetYaw=yaw;targetPitch=pitch;
    wake();
  };
  gallery?.addEventListener('close',wake);
  reduced.addEventListener('change',()=>{
    if(reduced.matches){stopFlight();targetYaw=yaw;targetPitch=pitch}
    wake();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopFlight();else wake()});
  stage.hidden=false;
  if(panels.length)root.querySelector('.world-preview').hidden=false;
  select(Math.max(0,chapters.findIndex(c=>c.open)),false);
  function visibility(inView){
    visible=inView;
    if(!visible){stopFlight();return}
    if(!track.length){build();sparks=makeSparks()}
    resize();
    if(width && height){draw(performance.now());wake()}
  }
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>visibility(entry.isIntersecting)).observe(stage);
  else visibility(true);
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(stage);
  else window.addEventListener('resize',resize);
})();
