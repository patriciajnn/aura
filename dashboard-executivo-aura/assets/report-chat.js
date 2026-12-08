(() => {
  const widget = document.querySelector('.report-chat');
  const launcher = widget.querySelector('.report-chat-launcher');
  const panel = widget.querySelector('.report-chat-panel');
  const frame = widget.querySelector('.report-chat-frame');
  const close = panel.querySelector('button');

  function closePanel() {
    panel.hidden = true;
    launcher.hidden = false;
    launcher.setAttribute('aria-expanded', 'false');
    const sheetClose = widget.closest('dialog:modal')?.querySelector('.directory-sheet.is-open .directory-sheet-close');
    (sheetClose || launcher).focus({preventScroll: true});
  }

  function handleEscape(event) {
    if (event.key === 'Escape' && !event.defaultPrevented && !panel.hidden) {
      event.preventDefault();
      closePanel();
    }
  }

  launcher.addEventListener('click', () => {
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    launcher.hidden = true;
    if (!frame.hasAttribute('src')) frame.src = frame.dataset.src;
    panel.focus({preventScroll: true});
  });

  close.addEventListener('click', closePanel);
  panel.addEventListener('keydown', handleEscape);
  frame.addEventListener('load', () => {
    frame.contentDocument?.addEventListener('keydown', handleEscape);
  });
})();
