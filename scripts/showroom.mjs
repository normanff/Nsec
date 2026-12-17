const unio = [
  ['worlds','Mundos'],['academy','Python Academy'],['battle','Battle Time'],['workshop','Oficina Python'],
  ['map','Mapa mental'],['achievements','Conquistas']
];
export const nexus = [
  ['painel','Visão geral','0.25','Acompanhe o que já foi feito na sessão e abra os módulos da bancada.'],
  ['celular','Espelhamento','0.25','Mantenha o painel do celular ao lado dos testes. Aqui ele aguarda um Android autorizado.'],
  ['monitor','Desempenho','0.19','Compare o uso de CPU, a memória e a temperatura ao longo de uma sessão de teste.'],
  ['automacao','Automação','0.23','Monte um fluxo de triagem com blocos e simule cada decisão antes de usá-lo na bancada.'],
  ['oficina','Oficina','0.24','Veja os recebimentos, as despesas e as ordens entregues. Os valores da captura são fictícios.'],
  ['ajustes','Preferências','0.25','Ajuste o tema e a disposição das abas para o seu jeito de trabalhar.']
];
export function showroom(html, chapters, isNexus=false){
  const product=isNexus?'NSEC Nexus':'UNIO Code';
  const screens=(isNexus?nexus:unio).map(([asset,title,version,description],i)=>{
    const src=isNexus?'assets/nexus-'+asset+'.png':'assets/'+asset+'.webp';
    const caption=isNexus?'v'+version+' · '+description:'';
    const label=isNexus?title+'. '+description:title+' no UNIO Code';
    return `<a href="${src}" ${i===0?'aria-current="true"':''} data-title="${title}" data-caption="${caption}" data-alt="${label}"><img src="${src}" alt=""><span><small>0${i+1}</small>${title}</span></a>`;
  });
  return html.replace('<!-- slides -->',screens.join(''))
    .replace('<!-- caption -->','v'+nexus[0][2]+' · '+nexus[0][3])
    .replace('<!-- viewer -->',`<dialog id="zoom" aria-label="Galeria do ${product}">
  <div><strong aria-live="polite"></strong><button type="button" aria-label="Fechar">Fechar ×</button></div>
  <div class="zoom-port" tabindex="0" role="region" aria-label="Detalhes da captura"><img alt=""></div>
  <div><button type="button" data-dir="-1">← Anterior</button><button type="button" data-scale aria-pressed="false">Ampliar</button><button type="button" data-dir="1">Próxima →</button></div>
</dialog>`)
    .replace('<!-- worlds -->',chapters.map(([,id,,title],i)=>
     `<a href="mundos.html#${id}"><img src="assets/${id}.svg" alt="" loading="lazy"><small>0${i+1}</small><b>${title}</b></a>`).join(''));
}
