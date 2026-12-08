(() => {
  const sidebar = document.querySelector('#app-sidebar, #dashboard-sidebar');
  const toggle = sidebar.querySelector('#sidebar-toggle, #collapse');
  const isReport = sidebar.id === 'dashboard-sidebar';
  const storageKey = 'aura.sidebar-expanded';

  function savedExpansion() {
    try {
      return localStorage.getItem(storageKey) === 'true';
    } catch {
      return false;
    }
  }

  function renderExpansion(expanded) {
    if (isReport) document.body.classList.toggle('collapsed', !expanded);
    else sidebar.classList.toggle('is-expanded', expanded);

    const label = expanded ? 'Recolher menu' : 'Expandir menu';
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', label);
    if (isReport) toggle.title = label + '.';
  }

  function setExpansion(expanded) {
    renderExpansion(expanded);
    try {
      localStorage.setItem(storageKey, String(expanded));
    } catch {
      // The current page can still toggle the sidebar when storage is unavailable.
    }
  }

  const entry = new URL(location.href);
  if (isReport && entry.searchParams.get('menu') === 'aberto') {
    setExpansion(true);
    entry.searchParams.delete('menu');
    history.replaceState(history.state, '', entry);
  } else {
    renderExpansion(savedExpansion());
  }

  toggle.addEventListener('click', () => setExpansion(toggle.getAttribute('aria-expanded') !== 'true'));
  window.addEventListener('pageshow', event => {
    if (event.persisted) renderExpansion(savedExpansion());
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey) renderExpansion(event.newValue === 'true');
  });

  if (!isReport) {
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
      setExpansion(false);
      toggle.focus({preventScroll: true});
    });
  }
})();
