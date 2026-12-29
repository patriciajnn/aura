(() => {
  const widget = document.querySelector('.report-chat');
  const launcher = widget.querySelector('.report-chat-launcher');
  const sidebarTrigger = document.querySelector('[data-report-chat-trigger]');
  const panel = widget.querySelector('.report-chat-panel');
  const frame = widget.querySelector('.report-chat-frame');
  const close = panel.querySelector('.report-chat-close');
  const expand = panel.querySelector('.report-chat-expand');
  let returnFocus = launcher;

  function openPanel(trigger = launcher) {
    if (panel.open) return;
    returnFocus = trigger;
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    sidebarTrigger.setAttribute('aria-expanded', 'true');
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
    sidebarTrigger.setAttribute('aria-expanded', 'false');
    const sheetClose = widget.closest('dialog:modal')?.querySelector('.directory-sheet.is-open .directory-sheet-close');
    const focusTarget = returnFocus.getClientRects().length ? returnFocus : launcher;
    (sheetClose || focusTarget).focus({preventScroll: true});
    if (wasExpanded) leaveExpandedHistory();
  }

  function handleEscape(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || !panel.open) return;
    event.preventDefault();
    if (panel.matches(':modal')) reduceChat();
    else closePanel();
  }

  launcher.addEventListener('click', () => openPanel());
  sidebarTrigger.addEventListener('click', () => {
    let trigger = sidebarTrigger;
    if (document.documentElement.classList.contains('mobile-navigation-open')) {
      document.querySelector('#collapse').click();
      trigger = document.querySelector('.mobile-menu-toggle');
    }
    openPanel(trigger);
    expand.focus({preventScroll: true});
  });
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
    openPanel();
    expand.focus({preventScroll: true});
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
  window.addEventListener('popstate', event => setExpanded(event.state?.auraChatExpanded === true));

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
  if (initialScenario) {
    selectScenario(initialScenario);
    setExpanded(true);
  }
})();
