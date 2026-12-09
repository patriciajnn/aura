(() => {
  const widget = document.querySelector('.report-chat');
  const launcher = widget.querySelector('.report-chat-launcher');
  const panel = widget.querySelector('.report-chat-panel');
  const frame = widget.querySelector('.report-chat-frame');
  const close = panel.querySelector('button');
  const expand = panel.querySelector('a');
  const mobile = matchMedia('(max-width: 640px)');
  let obscured = [];

  function setFullScreen(active) {
    if (widget.hasAttribute('data-mobile-fullscreen') === active) return;
    widget.toggleAttribute('data-mobile-fullscreen', active);
    expand.setAttribute('aria-label', active ? 'Reduzir chat' : 'Abrir Aura Responde em tela cheia');
    expand.title = active ? 'Reduzir chat' : 'Abrir em tela cheia';
    if (active) {
      panel.setAttribute('aria-modal', 'true');
      obscured = [...document.body.children, ...widget.parentElement.children]
        .filter(node => !node.contains(widget) && !node.matches('script, style, link'))
        .map(node => ({node, inert: node.inert}));
      for (const {node} of obscured) node.inert = true;
    } else {
      panel.removeAttribute('aria-modal');
      for (const {node, inert} of obscured) node.inert = inert;
      obscured = [];
    }
  }

  function reduceChat() {
    if (!widget.hasAttribute('data-mobile-fullscreen')) return;
    setFullScreen(false);
    if (history.state?.auraChatExpanded) history.back();
  }

  function openPanel() {
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    launcher.hidden = true;
    if (!frame.hasAttribute('src')) frame.src = frame.dataset.src;
    panel.focus({preventScroll: true});
  }

  function closePanel() {
    reduceChat();
    panel.hidden = true;
    launcher.hidden = false;
    launcher.setAttribute('aria-expanded', 'false');
    const sheetClose = widget.closest('dialog:modal')?.querySelector('.directory-sheet.is-open .directory-sheet-close');
    (sheetClose || launcher).focus({preventScroll: true});
  }

  function handleEscape(event) {
    if (event.key === 'Escape' && !event.defaultPrevented && !panel.hidden) {
      event.preventDefault();
      if (widget.hasAttribute('data-mobile-fullscreen')) {
        reduceChat();
        expand.focus({preventScroll: true});
      } else closePanel();
    }
  }

  launcher.addEventListener('click', openPanel);
  expand.addEventListener('click', event => {
    if (!mobile.matches || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (widget.hasAttribute('data-mobile-fullscreen')) reduceChat();
    else {
      history.pushState({...history.state, auraChatExpanded: true}, '');
      setFullScreen(true);
    }
  });
  window.addEventListener('popstate', event => {
    const expanded = mobile.matches && event.state?.auraChatExpanded === true;
    if (expanded && panel.hidden) openPanel();
    setFullScreen(expanded);
  });
  mobile.addEventListener('change', () => {
    if (!mobile.matches) reduceChat();
  });

  close.addEventListener('click', closePanel);
  panel.addEventListener('keydown', handleEscape);
  frame.addEventListener('load', () => {
    frame.contentDocument?.addEventListener('keydown', handleEscape);
  });
})();
