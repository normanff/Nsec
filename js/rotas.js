// Compatibilidade com links anteriores à integração do UNIO Code em Produtos.
(() => {
  const section = location.hash.slice(1);
  if (!section) return;
  const route = (page, anchor) => location.replace('/'+page+location.search+(anchor?'#'+anchor:''));
  if (/^mundo-[a-z]+$/.test(section)) return route('mundos.html', section);
  if (section === 'comecar') return route('manual-instalacao.html', 'manual');
  const aliases = {
    demo:'telas', recursos:'telas', 'como-aprender':'mundos', percurso:'mundos',
    mundos:'mundos', telas:'telas', capturas:'capturas', aviso:'aviso'
  };
  const anchor = /^exercise-/.test(section) ? 'telas' :
    Object.prototype.hasOwnProperty.call(aliases, section) && aliases[section];
  if (!anchor) return;
  if (location.pathname !== '/produtos.html') route('produtos.html', anchor);
  else if (anchor !== section) history.replaceState(null, '', '#'+anchor);
})();
