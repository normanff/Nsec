import {showroom,nexus} from './showroom.mjs';
import {studio} from './studio.mjs';
import { mkdir, copyFile, rm, readFile, writeFile, readdir } from 'node:fs/promises';

import { fileURLToPath } from 'node:url';

import path from 'node:path';

import { build } from 'esbuild';



const root = fileURLToPath(new URL('../', import.meta.url));

const output = path.resolve(root, 'dist');

if (path.dirname(output) !== path.resolve(root) || path.basename(output) !== 'dist') throw new Error('Invalid build output path');

// Only the generated dist directory under this project is replaced.

await rm(output, { recursive: true, force: true });

for (const folder of ['css', 'js', 'assets']) await mkdir(path.join(output, folder), { recursive: true });

for (const file of ['unio-code.html', 'manual-instalacao.html', 'privacidade.html', 'termos.html', 'robots.txt', 'sitemap.xml']) {
  await copyFile(path.join(root, file), path.join(output, file));
}


const productPage = await readFile(path.join(root, 'unio-code.html'), 'utf8');
const worldList = productPage.match(/<ol class="story-steps">([\s\S]*?)<\/ol>/)[1];
const entries = [...worldList.matchAll(/<li id="(mundo-[a-z]+)" class="(world-\d+)"><h3>([^<]+)<\/h3>([\s\S]*?)<\/li>/g)];
if (entries.length !== 7) throw new Error('A trilha precisa conter os sete mundos.');
await studio();
await writeFile('dist/produtos.html',showroom(await readFile('dist/produtos.html','utf8'),entries));
await writeFile('dist/nsec-nexus.html',showroom(await readFile('dist/nsec-nexus.html','utf8'),entries,true));
for(const [id] of nexus.slice(1))await copyFile('assets/nexus-'+id+'.png','dist/assets/nexus-'+id+'.png');
for(const [,id] of entries)await copyFile('assets/'+id+'.svg','dist/assets/'+id+'.svg');
const chapters = entries.map(([, id, theme, name, body]) =>
  `<details id="${id}" class="world-chapter ${theme}"><summary><img src="assets/${id}.svg" alt="" loading="lazy">${name}</summary><div class="chapter-body">${body}</div></details>`
).join('\n');
const atlas = await readFile(path.join(root, 'mundos.html'), 'utf8');
await writeFile(path.join(output, 'mundos.html'), atlas.replace('<!-- world-chapters -->', chapters));

for (const asset of ['nsec.svg','editorial.woff2','Instrument-Serif-LICENSE.txt','ondas.webp','nsec-social.jpg','favicon.svg', 'ambient-particles.svg', 'ambient-particles-still.svg', 'preview-unio.jpg', 'bancada-unio.webp', 'academy.webp', 'map.webp', 'battle.webp', 'world-atlas.svg', 'worlds.webp', 'workshop.webp', 'achievements.webp', 'InterVariable.woff2', 'Inter-LICENSE.txt']) await copyFile(path.join(root, 'assets', asset), path.join(output, 'assets', asset));

await build({ entryPoints: ['css/site.css','css/studio.css','css/showroom.css','css/edition.css','css/motion.css','css/fan.css'], outdir: path.join(output, 'css'), minify: true });

await build({ entryPoints: ['app', 'reveal', 'studio', 'rotas', 'showroom', 'motion', 'fan'].map(name => path.join(root, 'js', name + '.js')), outdir: path.join(output, 'js'), minify: true, target: 'es2020' });

// The browser needs the cross-document opt-in before the first external stylesheet arrives.
const transition='<style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>';
const gallery=await readFile(path.join(root,'scripts/gallery.html'),'utf8');
for(const file of await readdir(output)){
  if(!file.endsWith('.html'))continue;
  const page=path.join(output,file);
  let html=await readFile(page,'utf8');
  if(html.includes('<!-- viewer -->')){
    const id=file==='unio-code.html'?'viewer':'zoom';
    html=html.replace('<!-- viewer -->',gallery.replace('<!-- viewer-id -->',id))
      .replace('</head>','<link rel="stylesheet" href="css/fan.css">\n<script defer src="js/fan.js"></script>\n</head>');
  }
  await writeFile(page,html.replace(/<meta charset="utf-8">/i,tag=>tag+'\n'+transition));
}

console.log('Site compilado em dist/');

