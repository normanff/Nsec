import {readFile,writeFile,access,copyFile} from 'node:fs/promises';

const site='https://www.nsectech.com.br/';
const email='suporte.nesectech@gmail.com';
const pages=[
  ['index.html','Início','NSEC Tech · Estúdio de software','A NSEC Tech desenvolve ferramentas para aprender programação na prática. Conheça o estúdio e os produtos.'],
  ['produtos.html','Produtos','Produtos da NSEC Tech','Conheça o UNIO Code para estudar Python e o NSEC Nexus OMNISYSTEM para diagnóstico de Android e gestão da oficina.'],
  ['sobre.html','Sobre','Sobre a NSEC Tech · O estúdio','Saiba como a NSEC Tech constrói ferramentas para escrever, testar e entender código enquanto você aprende.']
];
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 20 4M5 4h15v15"/></svg>';
const brand='<a class="logo" href="/" aria-label="NSEC Tech, início"><img src="assets/nsec.svg" alt="" width="44" height="36">NSEC<span>Tech</span></a>';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');

export async function studio(){
  const catalog=JSON.parse(await readFile('produtos.json','utf8'));
  for(const item of catalog){
    for(const file of [item.icon,item.image,item.url]){
      if(!/^[a-z0-9-]+\.html$|^assets\/[\w.-]+$/.test(file))throw Error('Caminho inválido '+file);
      await access(file);
      if (file.startsWith('assets/')) await copyFile(file,'dist/'+file);
      else if (!['nsec-nexus.html','index.html','produtos.html','sobre.html','mundos.html'].includes(file)) await copyFile(file,'dist/'+file);
    }
  }
  function product(item){
    const {icon,image,name,stage,description,url,platform,category,alt}=Object.fromEntries(Object.entries(item).map(([k,v])=>[k,escape(v)]));
    return `<article class="feature">
      <div class="photo"><img src="${image}" alt="${alt}" loading="lazy"></div>
      <div class="product-info">
        <div class="spec"><span>${stage}</span> <i>/</i> ${category} <i>/</i> ${platform}</div>
        <h2><img src="${icon}" alt="" width="48" height="48">${name}</h2>
        <p>${description}</p>
        <a class="line-link" href="${url}">Conhecer ${name} ${arrow}</a>
      </div></article>`;
  }
  const nexusPage=['nsec-nexus.html','Produtos','NSEC Nexus OMNISYSTEM · NSEC Tech','Explore a bancada para assistência técnica Android no Windows. Veja as telas do NSEC Nexus e simule uma triagem de bateria.'];
  for(const [file,tab,title,desc] of [...pages,nexusPage]){
    const home=file==='index.html';
    const url=site+(home?'':file);
    const isNexus=file===nexusPage[0];
    const tour=tab==='Produtos';
    const switcher='<nav class="wrap product-switch" aria-label="Escolher produto">'+
      catalog.map(item=>{
        const href=item.url;
        return '<a href="'+href+'"'+(href===file?' aria-current="page"':'')+'><img src="'+item.icon+'" width="22" height="22" alt="">'+escape(item.name.replace(' OMNISYSTEM',''))+'</a>';
      }).join('')+'</nav>';
    const body=(await readFile(file,'utf8')).replaceAll('<!-- arrow -->',arrow)
      .replace('<!-- product-switch -->',switcher)
      .replace('<!-- showcase -->',(home?catalog.slice(0,1):catalog.filter(item=>item.url!==file)).map(product).join('\n'));
    const nav=pages.map(([source,label])=>`<a href="${source==='index.html'?'/':source}"${label===tab?' aria-current="page"':''}>${label}</a>`).join('');
    const graph=[
      {'@type':'Organization','@id':site+'#nsec',name:'NSEC Tech',url:site,email},
      {'@type':'WebSite','@id':site+'#site',name:'NSEC Tech',url:site,publisher:{'@id':site+'#nsec'}},
      {'@type':home?'WebPage':tab==='Sobre'?'AboutPage':isNexus?'WebPage':'CollectionPage',url,name:title,inLanguage:'pt-BR',isPartOf:{'@id':site+'#site'}}
    ];
    await writeFile('dist/'+file,`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#09090b">
<meta property="og:site_name" content="NSEC Tech">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${site}assets/${isNexus?'nexus-painel.png':'nsec-social.jpg'}">
<meta property="og:image:width" content="${isNexus?1512:1200}">
<meta property="og:image:height" content="${isNexus?948:630}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/nsec.svg" type="image/svg+xml">
<link rel="preload" href="assets/InterVariable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/studio.css">
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph})}</script>
${home||file==='produtos.html'?'<script src="js/rotas.js"></script>':''}
<script defer src="js/studio.js"></script>
<link rel="stylesheet" href="css/edition.css">
${tour?'<link rel="stylesheet" href="css/showroom.css"><script defer src="js/showroom.js"></script>':''}
${isNexus?'<script defer src="js/nexus.js"></script>':''}
<link rel="stylesheet" href="css/motion.css">
<script defer src="js/motion.js"></script>
</head>
<body id="inicio">
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
<header class="bar"><div class="wrap head">
${brand}
<button id="menu" type="button" aria-label="Abrir menu" aria-controls="nav" aria-expanded="false"><i></i><i></i></button>
<nav aria-label="Principal" id="nav">${nav}</nav>
<a href="#contato" class="talk">Fale conosco ${arrow}</a>
</div></header>
<main id="conteudo">${body}</main>
<footer id="contato"><div class="wrap">
<div class="contact"><h2>Fale conosco<span>.</span></h2>
<div><a href="mailto:${email}">${email} ${arrow}</a><button type="button" id="copy" hidden>Copiar e-mail</button><span id="feedback" role="status"></span></div></div>
<div class="base">${brand}<nav aria-label="Rodapé"><a href="produtos.html">Produtos</a><a href="sobre.html">Sobre</a><a href="privacidade.html">Privacidade</a><a href="termos.html">Termos de uso</a></nav><a class="top" href="#inicio" aria-label="Voltar ao início">${arrow}</a></div>
</div></footer>
</body></html>`);
  }
}
