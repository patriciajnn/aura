(() => {
  // The iframe cannot see the top-level visual viewport shrink above the keyboard.
  if (window !== window.top || !window.visualViewport) return;

  const viewport = window.visualViewport;
  const mobile = matchMedia('(max-width: 640px)');
  const widget = document.querySelector('.report-chat');
  const panel = widget?.querySelector('.report-chat-panel');
  const frame = widget?.querySelector('.report-chat-frame');
  const layout = widget ?? document.body;
  const editable = 'textarea, input:not([type]), input:is([type="text"], [type="search"], [type="email"], [type="url"], [type="tel"], [type="number"], [type="password"]), [contenteditable="true"]';
  let restingHeight = viewport.height;
  let layoutWidth = document.documentElement.clientWidth;
  let keyboardHeight;
  let updateFrame;

  function showLatestReply(chat) {
    const focused = chat?.activeElement;
    if (focused?.matches(editable) && focused.id !== 'chat-message') return;
    const history = chat?.querySelector('#welcome');
    if (!history?.clientHeight) return;
    const latest = Array.from(history.querySelectorAll('.reply .bubble'))
      .findLast(bubble => bubble.getClientRects().length);
    if (!latest) return;

    const visible = history.getBoundingClientRect();
    const reply = latest.getBoundingClientRect();
    const top = visible.top + 8;
    const bottom = visible.bottom - 8;
    if (reply.top >= top && reply.bottom <= bottom) return;

    const distance = reply.height <= bottom - top && reply.top < top
      ? reply.top - top
      : reply.bottom - bottom;
    history.scrollBy({top: distance, behavior: 'instant'});
  }

  function update() {
    updateFrame = undefined;
    const chat = frame ? frame.contentDocument : document;
    const field = chat?.activeElement;
    const writing = (!frame || document.activeElement === frame)
      && field?.matches(editable) && !field.readOnly && !field.disabled;
    const width = document.documentElement.clientWidth;
    if (width !== layoutWidth) {
      layoutWidth = width;
      restingHeight = viewport.height;
    }

    const reducedHeight = Math.max(restingHeight, window.innerHeight) - viewport.height;
    const open = mobile.matches && !panel?.hidden && Math.abs(viewport.scale - 1) < .05
      && (writing || keyboardHeight !== undefined) && reducedHeight >= 80;

    if (!open && !writing) restingHeight = viewport.height;
    layout.toggleAttribute('data-mobile-keyboard', open);
    if (frame) chat?.body?.toggleAttribute('data-mobile-keyboard', open);
    if (!open) {
      layout.style.removeProperty('--aura-visual-top');
      layout.style.removeProperty('--aura-visual-height');
      keyboardHeight = undefined;
      return;
    }

    layout.style.setProperty('--aura-visual-top', Math.max(0, viewport.offsetTop) + 'px');
    layout.style.setProperty('--aura-visual-height', viewport.height + 'px');
    if (keyboardHeight === undefined || viewport.height < keyboardHeight - 1) {
      requestAnimationFrame(() => showLatestReply(chat));
    }
    keyboardHeight = viewport.height;
  }

  function schedule() {
    if (updateFrame === undefined) updateFrame = requestAnimationFrame(update);
  }

  function watchChat(chat) {
    const history = chat?.querySelector('#welcome');
    if (!history) return;
    chat.addEventListener('focusin', schedule);
    chat.addEventListener('focusout', schedule);
    new MutationObserver(changes => {
      if (keyboardHeight === undefined) return;
      const hasReply = changes.some(change => [...change.addedNodes].some(node => node.matches?.('.reply')));
      if (hasReply) requestAnimationFrame(() => showLatestReply(chat));
    }).observe(history, {childList: true});
  }

  if (!frame) watchChat(document);
  frame?.addEventListener('load', () => {
    watchChat(frame.contentDocument);
    schedule();
  });
  if (panel) new MutationObserver(schedule).observe(panel, {attributes: true, attributeFilter: ['hidden']});
  mobile.addEventListener('change', schedule);
  viewport.addEventListener('resize', schedule);
  viewport.addEventListener('scroll', schedule);
  window.addEventListener('resize', schedule);
})();
