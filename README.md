# NSEC Tech

Site publicado em https://www.nsectech.com.br/ pelo repositório normanff/Nsec e Vercel. HTML, CSS, JavaScript e esbuild.

## Desenvolvimento

Node.js 20+. Execute npm ci, npm run build, npm test e npm run preview. Prévia em http://127.0.0.1:4181. Build somente em dist.

## Editar o catálogo

A página inicial, Produtos e Sobre são montadas por `scripts/studio.mjs` usando os trechos HTML da raiz. Para adicionar um produto, duplique a entrada em `produtos.json`, preencha os dados, adicione a página HTML completa na raiz e a capa e o ícone em `assets/`. Use nomes de arquivos sem espaços. Os dois primeiros produtos aparecem em destaque na página inicial. O campo `design` seleciona os recortes de tela definidos em `scripts/portal.mjs`. Se a interface da captura mudar, revise os retângulos em porcentagens (esquerda, topo, largura, altura). Inclua cada nova página em `sitemap.xml` e confira a prévia antes de publicar.

O UNIO Code e a galeria ficam em `produtos.html#telas`. A rota antiga redireciona para Produtos na Vercel e na prévia local. O arquivo `js/rotas.js` trata os atalhos antigos. As ilustrações da home são geradas em Canvas no navegador, com imagem estática se JavaScript estiver indisponível.

## NSEC Nexus OMNISYSTEM

A página `nsec-nexus.html` usa o cabeçalho de `scripts/studio.mjs` e o visualizador de `scripts/showroom.mjs`. As seis imagens originais em `assets/nexus-*.png` mostram versões de desenvolvimento de 0.19 a 0.25. Ao trocar uma captura, atualize sua versão e legenda. A triagem de carga é uma simulação local. Não inclua binários, links de instalação ou dados reais de clientes na vitrine.

## UNIO Code

O site usa o símbolo U da edição desktop, a foto da bancada e a fonte Inter hospedada localmente. A galeria reúne capturas da Beta 2.0.0 em WebP. Os arquivos estão em `assets/`. Consulte [a identidade visual](IDENTIDADE-VISUAL.md).

O manual de instalação está disponível e o download público permanece desativado. O suporte abre o aplicativo de e-mail do visitante. As páginas sobre a NSEC Tech, privacidade e termos de uso ficam acessíveis no rodapé de todas as páginas.

Os pedidos de aviso chegam a suporte.nsectech@gmail.com com o assunto “Aviso de lançamento do UNIO Code”. Ao abrir o download, a equipe deve responder individualmente aos interessados, deduplicar remetentes e excluir da fila quem pediu cancelamento. O site não dispara e-mails automaticamente.

O conteúdo editorial dos sete mundos fica na lista de `scripts/worlds.json`. O build usa a mesma lista para a rede neural de Produtos e para os capítulos de `mundos.html`. A projeção 3D em `js/neural.js` usa Canvas e coordenadas tridimensionais. O site preserva os links e os capítulos sem JavaScript, e dispensa as imagens antigas dos mundos.
