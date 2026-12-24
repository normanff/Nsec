const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const pages = ['index.html','produtos.html','nsec-nexus.html', 'mundos.html', 'sobre.html', 'manual-instalacao.html', 'privacidade.html', 'termos.html'];
const product = fs.readFileSync('dist/produtos.html', 'utf8');
const domain = 'https://www.nsectech.com.br/';

for (const page of pages) {
  test(page + ' has a unique identity and resolvable internal links', () => {
    const html = fs.readFileSync('dist/' + page, 'utf8');
    assert.match(html.split('<link')[0], /@media\(prefers-reduced-motion:no-preference\)\{@view-transition\{navigation:auto\}\}/);
    const canonical = domain + (page === 'index.html' ? '' : page);
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'));
    assert.ok(html.includes('property="og:url" content="' + canonical + '"'));
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(ids.length, new Set(ids).size);
    for (const [, id] of html.matchAll(/(?:aria-labelledby|aria-describedby|aria-controls)="([^"]+)"/g)) assert.ok(ids.includes(id), id);
    for (const [, ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const url = new URL(ref, canonical);
      if (url.origin !== new URL(domain).origin) continue;
      const target = path.join('dist', url.pathname === '/' ? 'index.html' : url.pathname);
      assert.ok(fs.existsSync(target), ref);
      if (url.hash) assert.ok(fs.readFileSync(target,'utf8').includes('id="' + url.hash.slice(1) + '"'), ref);
    }
    for(const [,address] of html.matchAll(/href="mailto:([^"?]+)/g)) assert.equal(address,'suporte.nsectech@gmail.com',page);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    assert.ok(graph.some(entity => entity['@type'] === 'Organization' && entity.name === 'NSEC Tech' && entity.email === 'suporte.nsectech@gmail.com'));
    assert.ok(fs.readFileSync('dist/sitemap.xml','utf8').includes('<loc>' + canonical + '</loc>'));
  });
}

test('UNIO lives in Produtos with an integrated gallery and no download or checkout', () => {
  assert.match(product, /href="#telas">Ver galeria/);
  assert.match(product, /<section id="telas"/);
  assert.match(product, /<dialog[^>]+id="zoom"/);
  assert.equal([...product.matchAll(/<figure class="screen-card">/g)].length,6);
  assert.match(product, /href="mailto:suporte\.nsectech@gmail\.com"/);
  assert.doesNotMatch(product, /unio-code\.html|#demo|exercise-form|id="comecar"|Testar desafio|target="_blank"|onclick=|\bdownload[=>]|\.(exe|msi|zip)\b|checkout/);
});

test('the retired page redirects to the catalog and is no longer indexed', () => {
  assert.ok(!fs.existsSync('dist/unio-code.html'));
  assert.doesNotMatch(fs.readFileSync('dist/sitemap.xml','utf8'),/unio-code\.html/);
  const {redirects} = JSON.parse(fs.readFileSync('vercel.json','utf8'));
  assert.ok(redirects.some(r=>r.source==='/unio-code.html' && r.destination==='/produtos.html' && r.permanent));
});

test('pages have distinct search and social titles and descriptions', () => {
  const titles = new Set(), descriptions = new Set();
  for (const page of pages) {
    const html = fs.readFileSync('dist/' + page, 'utf8');
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
    titles.add(title);
    descriptions.add(description);
    assert.ok(html.includes('property="og:title" content="' + title + '"'));
    assert.ok(html.includes('property="og:description" content="' + description + '"'));
    const image = new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
    assert.equal(image.origin, new URL(domain).origin);
    assert.ok(fs.statSync(path.join('dist',image.pathname)).size > 0);
    assert.match(html, /<footer[\s\S]*?<a class="(?:studio-wordmark|logo)" href="\/"/);
  }
  assert.equal(titles.size, pages.length);
  assert.equal(descriptions.size, pages.length);
  assert.match(fs.readFileSync('dist/robots.txt', 'utf8'), /Sitemap: https:\/\/www\.nsectech\.com\.br\/sitemap\.xml/);
});

test('gallery controls and launch request are available in the HTML', () => {
  const dialog = product.match(/<dialog\b[\s\S]+?<\/dialog>/)[0];
  for (const text of ['Fechar galeria','Anterior','Próxima']) assert.ok(dialog.includes('>' + text + '</button>'));
  assert.match(product, /<footer id="contato"/);
  assert.match(product, /aria-controls="capturas"/);
  const mail = new URL(product.match(/href="(mailto:[^"]+)" class="line-link">Pedir aviso de lançamento/)[1].replaceAll('&amp;','&'));
  assert.equal(mail.pathname,'suporte.nsectech@gmail.com');
  assert.equal(mail.searchParams.get('subject'),'Aviso de lançamento do UNIO Code');
  assert.match(mail.searchParams.get('body'), /download público/);
});

test('the world trail has seven ordered and directly reachable chapters', () => {
  const slugs = ['genesis','nexus','prisma','vortice','orbita','aurora','ascensao'];
  const story = product.match(/<section id="mundos"[\s\S]*?<\/section>/)[0];
  const guide = fs.readFileSync('dist/mundos.html','utf8');
  assert.deepEqual([...guide.matchAll(/<details id="mundo-([^"]+)"/g)].map(match => match[1]), slugs);
  for (const slug of slugs) {
    assert.ok(story.includes('href="mundos.html#mundo-' + slug + '"'));
    assert.ok(guide.includes('id="mundo-'+slug+'"'));
  }
});

test('the product page leads to the launch notice and the mobile world guide', () => {
  assert.doesNotMatch(product, /id="reserva"|href="#reserva"/);
  assert.ok(product.includes('id="aviso"'));
  assert.ok(product.includes('href="mundos.html"'));
  const guide = fs.readFileSync('dist/mundos.html', 'utf8');
  assert.equal([...guide.matchAll(/<details id="mundo-/g)].length, 7);
  assert.ok(!guide.includes('<!-- world-chapters -->'));
});

test('the studio links to a dedicated catalog with a page per product', () => {
  const studio = fs.readFileSync('dist/index.html','utf8');
  const catalog = fs.readFileSync('dist/produtos.html','utf8');
  const data = JSON.parse(fs.readFileSync('produtos.json','utf8'));
  assert.ok(data.length);
  assert.equal(new Set(data.map(p=>p.url)).size, data.length);
  assert.match(studio, /href="produtos.html">Explorar produtos/);
  assert.ok(studio.includes('href="'+data[0].url+'"'));
  for(const item of data) {
    assert.ok(catalog.includes('href="'+item.url+'"'));
    assert.ok(catalog.includes('src="'+item.image+'"'));
    assert.ok(catalog.includes('src="'+item.icon+'"'));
  }
});

test('both highlights link to their products with a base screen and three layers', () => {
  const home=fs.readFileSync('dist/index.html','utf8');
  const links=[...home.matchAll(/<a class="portal" data-design="(\w+)" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  assert.deepEqual(links.map(([,id,page])=>[id,page]),[['unio','produtos.html'],['nexus','nsec-nexus.html']]);
  for(const [,,page,markup] of links){
    const screen=fs.readFileSync('dist/'+page,'utf8').match(/id="screen" src="([^"]+)"/)[1];
    assert.equal(markup.split('src="'+screen+'"').length-1,4);
    assert.equal(markup.split('class="slice"').length-1,3);
    assert.equal(markup.split('class="well"').length-1,3);
    assert.match(markup,/<h3>/);
  }
  assert.doesNotThrow(()=>new vm.Script(fs.readFileSync('dist/js/portal.js','utf8')));
});

test('interactive product tour uses six real screens and seven interactive projects', () => {
  const html = fs.readFileSync('dist/produtos.html','utf8');
  for(const screen of ['worlds','academy','battle','workshop','map','achievements']) {
    assert.ok(html.includes('href="assets/'+screen+'.webp"'));
  }
  assert.equal([...html.matchAll(/class="world-info"/g)].length,7);
  assert.ok(html.includes('href="#telas"'));
  assert.ok(html.includes('id="zoom"'));
  assert.doesNotThrow(()=>new vm.Script(fs.readFileSync('dist/js/showroom.js','utf8')));
});

test('all pages load the motion layer, including motion preferences', () => {
  for (const page of pages) {
    const html = fs.readFileSync('dist/'+page,'utf8');
    for (const file of ['css/motion.css','js/motion.js']) assert.ok(html.includes(file));
  }
  assert.doesNotThrow(()=>new vm.Script(fs.readFileSync('dist/js/motion.js','utf8')));
  assert.match(fs.readFileSync('dist/css/motion.css','utf8'), /prefers-reduced-motion/);
  const product = fs.readFileSync('dist/produtos.html','utf8');
  assert.equal([...product.matchAll(/<img src="assets\/[a-z]+\.webp" width="1600" height="1000"/g)].length,6);
});

test('the home page keeps only the interactive wave with a static fallback', () => {
  const html=fs.readFileSync('dist/index.html','utf8');
  assert.match(html,/class="drawing">\s*<img src="assets\/ondas.webp"[^>]*>\s*<canvas/);
  assert.doesNotMatch(html,/art-control|art-name|data-step/);
  const studio=fs.readFileSync('dist/js/studio.js','utf8');
  assert.doesNotThrow(()=>new vm.Script(studio));
  assert.doesNotMatch(studio,/data-step|art-control|touchend/);
});

test('Nexus tour provides six local previews, a simulation and no installer',()=>{
  const html=fs.readFileSync('dist/nsec-nexus.html','utf8');
  const catalog=fs.readFileSync('dist/produtos.html','utf8');
  assert.match(catalog,/class="wrap product-switch"[\s\S]*?href="nsec-nexus.html"/);
  assert.match(html,/id="charge" min="0" max="100"/);
  assert.match(html,/<button [^>]*disabled>Baixar NSEC Nexus<\/button>/);
  assert.doesNotMatch(html,/\bdownload[=>]|<form|\.(exe|msi|apk|zip)\b|checkout|—|–/i);
  assert.equal(new Set([...html.matchAll(/data-title="([^"]+)"/g)].map(m=>m[1])).size,6);
  for(const name of ['painel','celular','monitor','automacao','oficina','ajustes']){
    assert.ok(html.includes('href="assets/nexus-'+name+'.png"'));
  }
  assert.ok(!fs.readdirSync('dist',{recursive:true}).some(x=>/\.(exe|msi|apk|zip)$/i.test(x)));
});

test('both product galleries share the fan viewer and retain their links', () => {
  for (const file of ['produtos.html','nsec-nexus.html']) {
    const html=fs.readFileSync('dist/'+file,'utf8');
    assert.equal(html.split('<dialog class="fan"').length,2);
    assert.equal(html.split('class="fan-wing ').length,3);
    for(const name of ['data-close','data-prev','data-next','data-zoom','css/fan.css','js/fan.js']){
      assert.ok(html.includes(name),file+' '+name);
    }
  }
  assert.doesNotMatch(product,/fan-world|fan-visit/);
  assert.doesNotThrow(()=>new vm.Script(fs.readFileSync('dist/js/fan.js','utf8')));
});

test('both views share seven neural targets and ship without world artwork',()=>{
  for(const file of ['produtos.html','mundos.html']){
    const html=fs.readFileSync('dist/'+file,'utf8');
    assert.match(html,/class="neural-stage" hidden/);
    assert.match(html,/src="js\/neural.js"/);
    assert.match(html,/href="css\/neural.css"/);
    assert.match(html,/class="neural-camera"[\s\S]*?class="fibers"[\s\S]*?class="signals"/);
    assert.match(html,/data-pause aria-label="Pausar animação"/);
    assert.match(html,/data-center aria-label="Centralizar a rede"/);
    const network=html.match(/class="synapses"[^]*?<\/div>/)[0];
    assert.equal(network.split('<button ').length-1,7);
    assert.doesNotMatch(html,/data-art=|mundo-[a-z-]+\.webp|world-atlas\.svg/);
  }
  assert.ok(!fs.readdirSync('dist/assets').some(f=>f.startsWith('mundo-')));
  assert.doesNotThrow(()=>new vm.Script(fs.readFileSync('dist/js/neural.js','utf8')));
});

test('the accessible world index retains the same order and project links as the previews',()=>{
  const worlds=JSON.parse(fs.readFileSync('scripts/worlds.json','utf8'));
  const links=part=>[...part.matchAll(/href="mundos.html#([^"]+)"/g)].map(m=>m[1]);
  const [preview,index]=product.split('class="neural-index"');
  for(const area of [preview,index])assert.deepEqual(links(area),worlds.map(w=>w.id));
  for(const world of worlds)assert.ok(preview.includes(world.summary));
});

test('visible copy has no long dashes',()=>{
  for(const file of pages){
    const html=fs.readFileSync('dist/'+file,'utf8');
    const text=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<[^>]+>/gi,' ');
    assert.doesNotMatch(text,/[\u2013-\u2015]|&(?:[mn]dash|#821[1-3]|#x201[3-5]);/i,file);
  }
});

test('only the Nexus demo loads the interactive phone and offers controls without dragging',()=>{
  for(const file of pages){
    const html=fs.readFileSync('dist/'+file,'utf8');
    assert.equal(html.includes('src="js/nexus.js"'),file==='nsec-nexus.html');
    if(file!=='nsec-nexus.html')continue;
    for(const id of ['nx-phone','nx-run','nx-assemble','branch-result','charge-value','nx-report','nx-report-title']){
      assert.ok(html.includes('id="'+id+'"'));
    }
    assert.equal(html.match(/data-turn=/g).length,2);
    assert.match(html,/aria-describedby="branch-result"/);
    assert.match(html,/aria-controls="nx-report"/);
    assert.ok(html.includes("Resultado simulado"));
  }
  assert.doesNotThrow(()=>new vm.Script(fs.readFileSync('dist/js/nexus.js','utf8')));
});

test('the studio lab starts with guided choices and keeps a readable example offline',()=>{
  const html=fs.readFileSync('dist/sobre.html','utf8');
  assert.match(html,/<section [^>]*id="live-example"/);
  assert.match(html,/id="nome"[^>]*value="Nova" readonly/);
  assert.match(html,/id="sandbox" hidden/);
  assert.match(html,/id="advance" hidden/);
  assert.deepEqual([...html.matchAll(/data-choice="(\w+)"/g)].map(m=>m[1]),['battery','storage']);
  assert.match(html,/<noscript>[\s\S]*?<summary>Conferir resposta<\/summary>/);
  assert.ok(html.includes('href="produtos.html#mundos"'));
  assert.ok(html.includes('href="nsec-nexus.html#triagem"'));
  assert.doesNotThrow(()=>new vm.Script(fs.readFileSync('dist/js/studio-lab.js','utf8')));
  for(const page of pages){
    const source=fs.readFileSync('dist/'+page,'utf8');
    assert.equal(source.includes('src="js/studio-lab.js"'),page==='sobre.html');
    assert.equal(source.includes('href="css/studio-lab.css"'),page==='sobre.html');
  }
});

test('navigation uses words instead of arrow icons',()=>{
  for(const page of pages){
    const html=fs.readFileSync('dist/'+page,'utf8');
    assert.doesNotMatch(html,/[\u2190-\u21ff\u2922]|M4 20 20 4M5 4h15v15|<!-- arrow -->/);
  }
  assert.match(fs.readFileSync('dist/sobre.html','utf8'),/<h2 id="lab-title">Codando<\/h2>/);
  assert.match(product,/aria-label="Captura anterior"[^>]*>Anterior<\/button>/);
  assert.match(product,/aria-label="Próxima captura"[^>]*>Próxima<\/button>/);
});
