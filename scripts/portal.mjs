// Panel bounds are percentages of the original screenshot, reused without extra downloads.
const panels={
  unio:[[0,0,15.3,100],[17.5,21.25,80.2,22],[60.5,45.2,37,46.1]],
  nexus:[[0,0,16.25,100],[18.3,21.4,50.7,24.8],[18.3,65.2,46.3,26.6]]
};

function orbit(){
  return Array.from({length:8},(_,i)=>
    `<ellipse cx="400" cy="250" rx="${343+i*13}" ry="${194+i*7}" transform="rotate(${-20+i*1.3} 400 250)" class="${i===2?'beam':'wire'}"/>`
  ).join('');
}

function circuit(){
  const traces=Array.from({length:5},(_,i)=>{
    const x=24+i*17,y=38+i*23;
    return `<path d="M${x} -5V${y}l105 105v95l94 94" class="${i===2?'beam':'wire'}"/><circle cx="${x}" cy="${y}" r="3"/>`;
  }).join('');
  return traces+`<g transform="translate(800 500) rotate(180)">${traces}</g>
    <g transform="translate(800 0) scale(-1 1)">${traces}</g>
    <g transform="translate(0 500) scale(1 -1)">${traces}</g>`;
}

export function portal({icon,image,name,stage,description,url,platform,alt,design}, heading){
  const crops=panels[design]||[];
  const title=name.replace(' OMNISYSTEM','');
  const bounds=crops.map(([x,y,w,h])=>`style="--x:${x};--y:${y};--w:${w};--h:${h}"`);
  const wells=bounds.map(box=>`<span class="well" ${box}></span>`).join('');
  const preview = design === 'nexus' ? ' srcset="assets/previews/painel.webp"' : '';
  const layers=bounds.map(box=>`<span class="slice" ${box}><img src="${image}"${preview} alt="" loading="lazy" decoding="async"></span>`).join('');
  return `<a class="portal" data-design="${design||'unio'}" href="${url}" aria-label="Conhecer ${name}">
    <div class="portal-art">
      <svg class="paths" viewBox="0 0 800 500" aria-hidden="true">${design==='nexus'?circuit():orbit()}</svg>
      <div class="projection">
        <div class="glass"><img src="${image}"${preview} alt="${alt}" loading="lazy" decoding="async">${wells}</div>
        ${layers}
      </div>
      <span class="glints" aria-hidden="true"></span>
    </div>
    <div class="portal-info">
      <${heading}><img src="${icon}" alt="" width="40" height="40">${title}</${heading}>
      <p>${description}</p>
      <div class="portal-meta">${stage} <span>·</span> ${platform}</div>
    </div>
  </a>`;
}
