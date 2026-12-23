const num = n => String(n).padStart(2, '0');

function scene(entries) {
  return `<div class="neural-stage" hidden>
    <div class="neural-camera">
      <canvas class="fibers" aria-hidden="true"></canvas>
      <canvas class="signals" aria-hidden="true"></canvas>
      <div class="synapses" role="group" aria-label="Selecionar mundo na rede 3D">
        ${entries.map(({title},i)=>`<button type="button" aria-label="${num(i+1)} · ${title}" aria-pressed="false"><span>${num(i+1)}</span></button>`).join('')}
      </div>
    </div>
    <div class="neural-tools">
      <span><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 15c-3-1-5-2-5-4 0-5 20-5 20 0 0 4-9 5-12 5m3-3-3 3 3 3M12 3v3m0 12v3"/></svg>Arraste para girar</span>
      <button type="button" data-pause aria-label="Pausar animação" title="Pausar animação">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5v14m8-14v14"/><path d="M7 4l12 8-12 8Z"/></svg>
      </button>
      <button type="button" data-center aria-label="Centralizar a rede" title="Centralizar a rede"><svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/></svg></button>
    </div>
  </div>`;
}

export function journey(entries) {
  return `<div class="neural">
    ${scene(entries)}
    <div class="world-preview" aria-live="polite" aria-atomic="true" hidden>
      ${entries.map(({id,title,level,summary})=>`<div class="world-info" hidden>
        <div class="world-level">${level}</div>
        <h3>${title}</h3>
        <p>${summary}</p>
        <a class="line-link" href="mundos.html#${id}">Ver projeto <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 20 4M5 4h15v15"/></svg></a>
      </div>`).join('')}
    </div>
    <div class="neural-index" role="group" aria-label="Mundos do UNIO Code">
      ${entries.map(({id,title},i)=>`<a href="mundos.html#${id}"><small>${num(i+1)}</small>${title}</a>`).join('')}
    </div>
  </div>`;
}

export function guide(entries){
  return `<div class="neural guide-network">
    ${scene(entries)}
    <div>
      <button class="button button-quiet" id="expand-all" aria-controls="chapters" type="button" hidden>Expandir todos</button>
      <div id="chapters">${entries.map(({id,title,body,level},i)=>
        `<details id="${id}" class="world-chapter">
          <summary><small>${num(i+1)}</small>${title}</summary>
          <div class="chapter-body"><span>${level}</span><p>${body}</p></div>
        </details>`).join('\n')}
      </div>
    </div>
  </div>`;
}
