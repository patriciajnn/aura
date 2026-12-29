(() => {
  const widget = document.querySelector('.report-chat');
  const launcher = widget.querySelector('.report-chat-launcher');
  const chatLink = document.querySelector('[data-aura-page-link]');
  const reportLink = document.querySelector('[data-report-page-link]');
  const report = document.querySelector('#executivo');
  const pageTitle = widget.querySelector('.report-chat-page-title');
  const panel = widget.querySelector('.report-chat-panel');
  const frame = widget.querySelector('.report-chat-frame');
  const close = panel.querySelector('.report-chat-close');
  const expand = panel.querySelector('.report-chat-expand');
  const reportTitle = document.title;
  const mobileMenu = document.querySelector('.mobile-menu-toggle');
  let restoreCompact = false;
  let reportScroll = 0;

  function openPanel() {
    if (panel.open) return;
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    launcher.hidden = true;
    if (!frame.hasAttribute('src')) frame.src = frame.dataset.src;
    panel.show();
    expand.focus({preventScroll: true});
  }

  function setExpanded(expanded) {
    if (panel.matches(':modal') === expanded) return;
    if (expanded) openPanel();
    panel.close();
    if (expanded) panel.showModal();
    else panel.show();
    expand.setAttribute('aria-label', expanded ? 'Reduzir chat' : 'Ampliar chat');
    expand.title = expanded ? 'Reduzir chat' : 'Ampliar chat';
    expand.focus({preventScroll: true});
  }

  function leaveExpandedHistory() {
    if (history.state?.auraChatExpanded) history.back();
  }

  function reduceChat() {
    setExpanded(false);
    leaveExpandedHistory();
  }

  function closePanel() {
    const wasExpanded = panel.matches(':modal');
    panel.close();
    panel.hidden = true;
    expand.setAttribute('aria-label', 'Ampliar chat');
    expand.title = 'Ampliar chat';
    launcher.hidden = false;
    launcher.setAttribute('aria-expanded', 'false');
    const sheetClose = widget.closest('dialog:modal')?.querySelector('.directory-sheet.is-open .directory-sheet-close');
    (sheetClose || launcher).focus({preventScroll: true});
    if (wasExpanded) leaveExpandedHistory();
  }

  function handleEscape(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || !panel.open || widget.hasAttribute('data-chat-page')) return;
    event.preventDefault();
    if (panel.matches(':modal')) reduceChat();
    else closePanel();
  }

  launcher.addEventListener('click', () => openPanel());

  function pageURL(isChatPage) {
    const url = new URL(location.href);
    url.hash = '';
    if (isChatPage) url.searchParams.set('pagina', 'aura-responde');
    else url.searchParams.delete('pagina');
    return url;
  }

  function renderPage({focus = false} = {}) {
    const showChat = new URLSearchParams(location.search).get('pagina') === 'aura-responde';
    const wasChat = widget.hasAttribute('data-chat-page');
    chatLink.href = pageURL(true);
    reportLink.href = showChat ? pageURL(false) : '#executivo';
    if (showChat === wasChat) return showChat;

    if (showChat) reportScroll = window.scrollY;
    widget.toggleAttribute('data-chat-page', showChat);
    report.hidden = showChat;
    pageTitle.hidden = !showChat;
    document.title = showChat ? 'Aura Responde' : reportTitle;
    for (const [link, current] of [[chatLink, showChat], [reportLink, !showChat]]) {
      link.classList.toggle('active', current);
      if (current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }

    if (showChat) {
      restoreCompact = panel.open;
      setExpanded(false);
      openPanel();
      widget.setAttribute('role', 'main');
      panel.setAttribute('role', 'region');
      panel.setAttribute('aria-label', 'Conversa com a Aura');
      panel.removeAttribute('aria-labelledby');
      if (focus) pageTitle.focus({preventScroll: true});
    } else {
      widget.removeAttribute('role');
      panel.removeAttribute('role');
      panel.removeAttribute('aria-label');
      panel.setAttribute('aria-labelledby', 'report-chat-title');
      if (!restoreCompact) closePanel();
      window.scrollTo({top: reportScroll, behavior: 'instant'});
      if (focus) {
        const target = mobileMenu.getClientRects().length ? mobileMenu : reportLink;
        target.focus({preventScroll: true});
      }
    }
    return showChat;
  }

  for (const link of [chatLink, reportLink]) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const showChat = link === chatLink;
      const isChatPage = widget.hasAttribute('data-chat-page');
      if (!showChat && !isChatPage) return;
      event.preventDefault();
      if (showChat === isChatPage) return;
      history.pushState({...history.state, auraChatExpanded: false}, '', pageURL(showChat));
      renderPage({focus: true});
    });
  }
  const profileMenu = document.querySelector('.user-account-menu');
  const scenarioButtons = [...profileMenu.querySelectorAll('button[data-aura-scenario]')];
  function selectScenario(option) {
    const source = new URL(frame.dataset.src, location.href);
    source.searchParams.set('cenario', option.dataset.auraScenario);
    if (frame.src !== source.href || option.dataset.auraScenario === 'fora-do-escopo') frame.src = source.href;
    for (const button of scenarioButtons) button.setAttribute('aria-checked', String(button === option));
  }

  profileMenu.addEventListener('click', event => {
    const option = event.target.closest('button[data-aura-scenario]');
    if (!option) return;
    selectScenario(option);
    if (document.documentElement.classList.contains('mobile-navigation-open')) {
      document.querySelector('#collapse').click();
    }
    if (!widget.hasAttribute('data-chat-page')) {
      openPanel();
      expand.focus({preventScroll: true});
    }
  });
  expand.addEventListener('click', () => {
    if (panel.matches(':modal')) {
      reduceChat();
      return;
    }
    if (!history.state?.auraChatExpanded) {
      history.pushState({...history.state, auraChatExpanded: true}, '');
    }
    setExpanded(true);
  });
  window.addEventListener('popstate', event => {
    const changedPage = (new URLSearchParams(location.search).get('pagina') === 'aura-responde') !== widget.hasAttribute('data-chat-page');
    if (!renderPage({focus: changedPage})) setExpanded(event.state?.auraChatExpanded === true);
  });

  close.addEventListener('click', closePanel);
  panel.addEventListener('cancel', event => {
    event.preventDefault();
    reduceChat();
  });
  panel.addEventListener('keydown', handleEscape);
  frame.addEventListener('load', () => {
    frame.contentDocument?.addEventListener('keydown', handleEscape);
  });

  const requestedScenario = new URLSearchParams(location.search).get('cenario');
  const initialScenario = scenarioButtons.find(button => button.dataset.auraScenario === requestedScenario);
  if (initialScenario) selectScenario(initialScenario);
  if (!renderPage() && initialScenario) setExpanded(true);
})();
