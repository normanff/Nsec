(() => {
  const button = document.getElementById('expand-all');
  if (!button) return;
  const chapters = [...document.querySelectorAll('.world-chapter')];
  function refresh() {
    const allOpen = chapters.every(chapter => chapter.open);
    button.textContent = allOpen ? 'Recolher todos' : 'Expandir todos';
  }
  function openLinkedWorld() {
    const linked = chapters.find(chapter => '#' + chapter.id === location.hash);
    if (linked) linked.open = true;
  }
  button.addEventListener('click', () => {
    const open = !chapters.every(chapter => chapter.open);
    chapters.forEach(chapter => { chapter.open = open; });
    refresh();
  });
  chapters.forEach(chapter => chapter.addEventListener('toggle', refresh));
  addEventListener('hashchange', openLinkedWorld);
  openLinkedWorld();
  refresh();
  button.hidden = false;
})();
