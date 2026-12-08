(() => {
  const sidebar = document.currentScript.closest('#app-sidebar, #dashboard-sidebar');
  const root = document.documentElement;
  const isReport = sidebar.id === 'dashboard-sidebar';
  const storageKey = 'aura.sidebar-expanded';
  const entry = new URL(location.href);
  const opensAfterSignIn = isReport && entry.searchParams.get('menu') === 'aberto';
  let toggle;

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

    if (!toggle) return;
    const label = expanded ? 'Recolher menu' : 'Expandir menu';
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', label);
    if (isReport) toggle.title = label + '.';
  }

  function renderWithoutMotion(expanded) {
    root.classList.add('sidebar-initializing');
    renderExpansion(expanded);
    // Commit the restored layout before re-enabling transitions for the toggle.
    void sidebar.offsetWidth;
    root.classList.remove('sidebar-initializing');
  }

  function setExpansion(expanded) {
    renderExpansion(expanded);
    try {
      localStorage.setItem(storageKey, String(expanded));
    } catch {
      // The current page can still toggle the sidebar when storage is unavailable.
    }
  }

  const initialExpansion = opensAfterSignIn || savedExpansion();
  root.classList.add('sidebar-initializing');
  renderExpansion(initialExpansion);

  document.addEventListener('DOMContentLoaded', () => {
    toggle = sidebar.querySelector('#sidebar-toggle, #collapse');
    renderWithoutMotion(initialExpansion);
    if (opensAfterSignIn) {
      setExpansion(true);
      entry.searchParams.delete('menu');
      history.replaceState(history.state, '', entry);
    }

    toggle.addEventListener('click', () => setExpansion(toggle.getAttribute('aria-expanded') !== 'true'));
    window.addEventListener('pageshow', event => {
      if (event.persisted) renderWithoutMotion(savedExpansion());
    });
    window.addEventListener('storage', event => {
      if (event.key === storageKey) renderWithoutMotion(event.newValue === 'true');
    });

    if (!isReport && !document.body.classList.contains('report-chat-compact')) {
      document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || toggle.getAttribute('aria-expanded') !== 'true') return;
        setExpansion(false);
        toggle.focus({preventScroll: true});
      });
    }
  }, {once: true});
})();
