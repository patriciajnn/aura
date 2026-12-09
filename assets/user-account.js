(() => {
  const notifications = document.querySelector('.sidebar-notification-panel');
  const notificationTrigger = document.querySelector('.sidebar-notifications');
  const notificationArea = notificationTrigger.parentElement;
  const sidebarFooter = notificationArea.parentElement;
  const mobileBar = document.querySelector('.mobile-menu-bar');
  const mobile = matchMedia('(max-width: 640px)');
  const seenKey = 'aura.preview-notifications-seen';

  function moveNotifications() {
    const destination = mobile.matches && !document.body.classList.contains('report-chat-compact')
      ? mobileBar : sidebarFooter;
    if (notificationArea.parentElement === destination) return;
    if (notifications.matches(':popover-open')) notifications.hidePopover();
    if (destination === mobileBar) destination.append(notificationArea);
    else destination.prepend(notificationArea);
  }

  function showUnread(unread) {
    const label = unread ? 'Notificações, avisos não lidos' : 'Notificações';
    notificationTrigger.toggleAttribute('data-unread', unread);
    notificationTrigger.setAttribute('aria-label', label);
    notificationTrigger.title = label;
  }

  let unread = true;
  try {
    unread = sessionStorage.getItem(seenKey) !== 'true';
  } catch {
    // The indicator can still be cleared on this page when storage is unavailable.
  }
  showUnread(unread);
  moveNotifications();
  mobile.addEventListener('change', moveNotifications);
  mobileBar.querySelector('.mobile-menu-toggle').addEventListener('click', () => {
    if (notifications.matches(':popover-open')) notifications.hidePopover();
  });

  function positionNotifications() {
    const anchor = notificationTrigger.getBoundingClientRect();
    const spaceAbove = Math.max(0, anchor.top - 16);
    const spaceBelow = Math.max(0, innerHeight - anchor.bottom - 16);
    const opensAbove = spaceAbove >= spaceBelow;
    notifications.style.setProperty('--notification-anchor-left', anchor.left + 'px');
    notifications.style.setProperty('--notification-top', opensAbove ? 'auto' : (anchor.bottom + 8) + 'px');
    notifications.style.setProperty('--notification-bottom', opensAbove ? (innerHeight - anchor.top + 8) + 'px' : 'auto');
    notifications.style.setProperty('--notification-available-height', Math.max(spaceAbove, spaceBelow) + 'px');
  }

  notifications.addEventListener('beforetoggle', event => {
    if (event.newState !== 'open') return;
    positionNotifications();
  });
  notifications.addEventListener('toggle', event => {
    if (event.newState !== 'open') return;
    showUnread(false);
    try {
      sessionStorage.setItem(seenKey, 'true');
    } catch {
      // Storage is only needed to keep the simulation in sync across pages.
    }
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try {
      showUnread(sessionStorage.getItem(seenKey) !== 'true');
    } catch {
      // Preserve the current indicator when storage is unavailable.
    }
  });
  window.addEventListener('resize', () => {
    if (notifications.matches(':popover-open')) positionNotifications();
  });

  const account = document.querySelector('.user-account');
  const trigger = account.querySelector('.user-account-trigger');
  const menu = account.querySelector('.user-account-menu');
  const options = [...menu.querySelectorAll('[role="menuitemradio"]')];

  function close({restoreFocus = false} = {}) {
    trigger.setAttribute('aria-expanded', 'false');
    menu.hidden = true;
    if (restoreFocus) trigger.focus({preventScroll: true});
  }

  function open(option) {
    const spaceAbove = trigger.getBoundingClientRect().top - 14;
    menu.style.setProperty('--profile-menu-space', Math.max(44, spaceAbove) + 'px');
    trigger.setAttribute('aria-expanded', 'true');
    menu.hidden = false;
    option.focus({preventScroll: true});
    option.scrollIntoView({block: 'nearest'});
  }

  trigger.addEventListener('click', () => {
    if (!menu.hidden) {
      close({restoreFocus: true});
      return;
    }
    open(options.find(option => option.getAttribute('aria-checked') === 'true') ?? options[0]);
  });

  trigger.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    open(event.key === 'ArrowUp' ? options.at(-1) : options[0]);
  });

  menu.addEventListener('click', event => {
    const option = event.target.closest('[role="menuitemradio"]');
    if (option?.getAttribute('aria-checked') !== 'true') return;
    event.preventDefault();
    close({restoreFocus: true});
  });

  account.addEventListener('keydown', event => {
    if (menu.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close({restoreFocus: true});
    } else if (event.key === 'Tab') {
      close({restoreFocus: true});
    }
  });

  menu.addEventListener('keydown', event => {
    const index = options.indexOf(document.activeElement);
    const last = options.length - 1;
    if (event.key === ' ' && document.activeElement.matches('a')) {
      event.preventDefault();
      document.activeElement.click();
      return;
    }
    const next = {
      ArrowDown: (index + 1) % options.length,
      ArrowUp: (index + last) % options.length,
      Home: 0,
      End: last
    }[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    options[next].focus({preventScroll: true});
    options[next].scrollIntoView({block: 'nearest'});
  });

  document.addEventListener('pointerdown', event => {
    if (!menu.hidden && !account.contains(event.target)) {
      close({restoreFocus: menu.contains(document.activeElement)});
    }
  });

  document.addEventListener('focusin', event => {
    if (!menu.hidden && !account.contains(event.target)) close();
  });
})();
