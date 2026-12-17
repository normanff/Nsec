const slides = [
  ['worlds','Mundos'],['academy','Python Academy'],['battle','Battle Time'],['workshop','Oficina Python'],
  ['map','Mapa mental'],['achievements','Conquistas']
];
export function showroom(html, chapters){
  return html.replace('<!-- slides -->',slides.map(([asset,title],i)=>
    `<a href="assets/${asset}.webp" ${i===0?'aria-current="true"':''}><img src="assets/${asset}.webp" alt=""><span><small>0${i+1}</small>${title}</span></a>`).join(''))
    .replace('<!-- worlds -->',chapters.map(([,id,,title],i)=>
     `<a href="mundos.html#${id}"><img src="assets/${id}.svg" alt="" loading="lazy"><small>0${i+1}</small><b>${title}</b></a>`).join(''));
}
