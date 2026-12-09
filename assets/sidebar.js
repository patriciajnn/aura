(() => {
  const sidebar = document.currentScript.closest('#app-sidebar, #dashboard-sidebar');
  const root = document.documentElement;
  const isReport = sidebar.id === 'dashboard-sidebar';
  const storageKey = 'aura.sidebar-expanded';
  const entry = new URL(location.href);
  const opensAfterSignIn = isReport && entry.searchParams.get('menu') === 'aberto';
  const compact = document.body.classList.contains('report-chat-compact');
  const mobile = matchMedia('(max-width: 640px)');
  const mobileToggle = document.querySelector('.mobile-menu-toggle');
  const backdrop = document.querySelector('.mobile-menu-backdrop');
  let navigation;
  let toggle;
  let background = [];

  if (!compact) root.classList.add('mobile-nav-ready');

  function updateScrollHint() {
    const area = mobile.matches ? sidebar : navigation;
    const top = area.scrollTop;
    area.toggleAttribute('data-sidebar-scroll-above', top > 1);
    area.toggleAttribute('data-sidebar-scroll-below', area.scrollHeight - area.clientHeight - top > 1);
  }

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
    const label = mobile.matches && !compact ? 'Fechar menu' : expanded ? 'Recolher menu' : 'Expandir menu';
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

  function setMobileMenu(open, restoreFocus = true) {
    if (root.classList.contains('mobile-navigation-open') === open) return;

    root.classList.toggle('mobile-navigation-open', open);
    mobileToggle.setAttribute('aria-expanded', String(open));
    renderExpansion(open);
    if (open) {
      sidebar.setAttribute('role', 'dialog');
      sidebar.setAttribute('aria-modal', 'true');
      background = [...document.body.children]
        .filter(node => node !== sidebar && node !== backdrop && !node.matches('script, style, link'))
        .map(node => ({node, inert: node.inert}));
      for (const {node} of background) node.inert = true;
      toggle.focus({preventScroll: true});
    } else {
      sidebar.querySelector('.sidebar-notification-panel:popover-open')?.hidePopover();
      sidebar.removeAttribute('role');
      sidebar.removeAttribute('aria-modal');
      for (const {node, inert} of background) node.inert = inert;
      background = [];
      if (restoreFocus) mobileToggle.focus({preventScroll: true});
    }
    updateScrollHint();
  }

  const initialExpansion = !compact && !mobile.matches && (opensAfterSignIn || savedExpansion());
  root.classList.add('sidebar-initializing');
  renderExpansion(initialExpansion);

  document.addEventListener('DOMContentLoaded', () => {
    toggle = sidebar.querySelector('#sidebar-toggle, #collapse');
    renderWithoutMotion(initialExpansion);
    if (opensAfterSignIn) {
      if (!mobile.matches) setExpansion(true);
      entry.searchParams.delete('menu');
      history.replaceState(history.state, '', entry);
    }

    toggle.addEventListener('click', () => {
      if (mobile.matches) setMobileMenu(false);
      else setExpansion(toggle.getAttribute('aria-expanded') !== 'true');
    });
    window.addEventListener('pageshow', event => {
      if (!event.persisted || compact) return;
      if (mobile.matches) setMobileMenu(false, false);
      else renderWithoutMotion(savedExpansion());
    });
    window.addEventListener('storage', event => {
      if (!mobile.matches && !compact && event.key === storageKey) renderWithoutMotion(event.newValue === 'true');
    });

    if (compact) return;

    navigation = sidebar.querySelector('nav');
    for (const area of [sidebar, navigation]) {
      area.addEventListener('scroll', updateScrollHint, {passive: true});
    }
    const resizeObserver = new ResizeObserver(updateScrollHint);
    for (const item of [sidebar, navigation, ...navigation.children, sidebar.querySelector('.sidebar-account-footer')]) {
      resizeObserver.observe(item);
    }
    updateScrollHint();

    mobile.addEventListener('change', () => {
      setMobileMenu(false, false);
      renderWithoutMotion(!mobile.matches && savedExpansion());
      const inactiveArea = mobile.matches ? navigation : sidebar;
      inactiveArea.removeAttribute('data-sidebar-scroll-above');
      inactiveArea.removeAttribute('data-sidebar-scroll-below');
      updateScrollHint();
    });
    mobileToggle.addEventListener('click', () => setMobileMenu(true));
    backdrop.addEventListener('click', () => setMobileMenu(false));
    const previewNotice = document.getElementById('sidebar-preview-notice');
    sidebar.addEventListener('click', event => {
      const item = event.target.closest('nav :is(a, button), a[href^="#"]');
      if (!item) return;

      setMobileMenu(false);
      if (item.hasAttribute('data-preview-only')) previewNotice.showModal();
    }, {capture: true});
    previewNotice.addEventListener('click', event => {
      if (event.target !== previewNotice) return;
      const {left, right, top, bottom} = previewNotice.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
        previewNotice.close();
      }
    });

    document.addEventListener('keydown', event => {
      if (event.defaultPrevented) return;
      if (root.classList.contains('mobile-navigation-open')) {
        if (event.key === 'Escape' && !sidebar.querySelector(':popover-open')) {
          event.preventDefault();
          setMobileMenu(false);
        }
        if (event.key === 'Tab') {
          const controls = [...sidebar.querySelectorAll('a[href], button')]
            .filter(control => control.tabIndex >= 0 && !control.disabled && control.getClientRects().length);
          const end = event.shiftKey ? controls[0] : controls.at(-1);
          if (document.activeElement === end || !sidebar.contains(document.activeElement)) {
            event.preventDefault();
            (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
          }
        }
      } else if (!mobile.matches && !isReport && event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setExpansion(false);
        toggle.focus({preventScroll: true});
      }
    });
  }, {once: true});
})();
