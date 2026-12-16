// Links da antiga página inicial continuam abrindo a seção correspondente.
(() => {
  const section = location.hash.slice(1);
  if (/^(demo|mundos|mundo-[a-z]+|telas|capturas|recursos|como-aprender|percurso|comecar|aviso|exercise-\w+)$/.test(section))
    location.replace('/unio-code.html' + location.search + location.hash);
})();
