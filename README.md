# NSEC Tech

Site da [NSEC Tech](https://www.nsectech.com.br/), desenvolvido em HTML, CSS e JavaScript.

- [UNIO Code](https://www.nsectech.com.br/produtos.html) reúne aulas e projetos de Python. Explore os sete mundos na rede neural interativa e veja as capturas do aplicativo.
- [NSEC Nexus OMNISYSTEM](https://www.nsectech.com.br/nsec-nexus.html) ajuda oficinas a diagnosticar aparelhos Android e acompanhar ordens de serviço. A demonstração simula uma triagem com um celular 3D em cinco camadas.

## Executar localmente

Com Node.js 20 ou superior, execute na raiz do projeto.

```sh
npm ci
npm run build
npm test
npm run preview
```

Abra [a prévia local](http://127.0.0.1:4181/). Após editar os arquivos, execute `npm run build` novamente. A Vercel publica a pasta `dist/`.

## Atualizar o conteúdo

- [Catálogo](produtos.json) · nomes, descrições, ícones e destaques.
- [Galerias](scripts/showroom.mjs) · ordem das capturas e legendas.
- [Mundos](scripts/worlds.json) · conteúdo da rede neural e da trilha.
- [Identidade visual](IDENTIDADE-VISUAL.md) · marcas, cores e tipografia.
