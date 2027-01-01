import {journey} from './neural.mjs';
const unio = [
  ["academy","Python Academy","Aula Seu primeiro sinal com a saída de print no modo Explorar","Acompanhe a saída de cada instrução."],
  ["map","Mapa mental","Mapa dos sete mundos com Gênesis selecionado","Encontre o módulo que quer estudar."],
  ["battle","Battle Time","Prova Primeiro sprint com a solução no editor e o cronômetro em andamento","Escreva sua solução antes de o tempo acabar."],
  ["worlds","Mundos","As sete paisagens da trilha com a ponte de Gênesis em destaque","Explore a primeira etapa da trilha em Gênesis."],
  ["workshop","Oficina Python","Oficina Python de Gênesis com o projeto Central de um festival","Organize um festival com variáveis e cálculos."],
  ["achievements","Conquistas","Coleção de conquistas com medalhas de aulas, desafios e projetos","Acompanhe as medalhas de aulas, desafios e projetos."]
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
  const tour = isNexus ? nexus : [3,0,2,4,1,5].map(index=>unio[index]);
  const screens=tour.map(([asset,title,detail,description],i)=>{
    const src=isNexus?'assets/nexus-'+asset+'.png':'assets/'+asset+'.webp';
    const thumbnail = 'assets/previews/' + (isNexus ? 'nexus-' : '') + asset + '.webp';
    const caption=isNexus?'v'+detail+' · '+description:'';
    const label=isNexus?title+'. '+description:detail;
    return `<a href="${src}" ${i===0?'aria-current="true"':''} data-title="${title}" data-caption="${caption}" data-alt="${label}"><img src="${thumbnail}" alt="" loading="lazy" decoding="async" width="200" height="125"><span><small>0${i+1}</small>${title}</span></a>`;
  });
  return html.replace('<!-- slides -->',screens.join(''))
    .replace('<!-- unio-gallery -->',()=>unio.map(([asset,name,alt,description])=>
      `<figure class="screen-card"><a href="assets/${asset}.webp" aria-label="Ampliar ${name}"><img src="assets/${asset}.webp" width="1600" height="1000" loading="lazy" decoding="async" alt="${alt}"></a><figcaption><strong>${name}</strong><span>${description}</span></figcaption></figure>`).join('\n    '))
    .replace('<!-- caption -->','v'+nexus[0][2]+' · '+nexus[0][3])
    .replace('<!-- worlds -->',()=>journey(chapters));
}
