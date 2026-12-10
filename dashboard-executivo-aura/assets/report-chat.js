(() => {
  const widget = document.querySelector('.report-chat');
  const launcher = widget.querySelector('.report-chat-launcher');
  const launcherLabel = launcher.querySelector('.report-chat-launcher-label');
  const panel = widget.querySelector('.report-chat-panel');
  const frame = widget.querySelector('.report-chat-frame');
  const close = panel.querySelector('.report-chat-close');
  const expand = panel.querySelector('.report-chat-expand');

  function openPanel() {
    if (panel.open) return;
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    launcher.hidden = true;
    if (!frame.hasAttribute('src')) frame.src = frame.dataset.src;
    panel.show();
    launcherLabel.hidden = true;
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
    if (event.key !== 'Escape' || event.defaultPrevented || !panel.open) return;
    event.preventDefault();
    if (panel.matches(':modal')) reduceChat();
    else closePanel();
  }

  launcher.addEventListener('click', openPanel);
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
})();
