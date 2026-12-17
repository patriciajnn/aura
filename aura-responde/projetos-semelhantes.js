(() => {
  const chat = document.querySelector('.chat');
  const dialog = document.getElementById('similar-project-detail');
  const heading = document.getElementById('similar-project-title');
  const detail = document.querySelector('.similar-project-detail-body');
  const conversation = document.getElementById('welcome');
  let trigger;

  function showProjectPanel() {
    if (chat.clientWidth >= 720) dialog.show();
    else dialog.showModal();
    heading.focus({preventScroll: true});
  }

  for (const button of chat.querySelectorAll('[data-project-details]')) {
    const name = button.closest('[data-project-summary]').querySelector('strong').textContent;
    button.setAttribute('aria-label', 'Detalhes do projeto ' + name);
  }

  chat.addEventListener('click', event => {
    const button = event.target.closest('[data-project-details]');
    if (!button) return;
    const project = button.closest('[data-project-summary]');
    const offset = button.getBoundingClientRect().top;
    trigger = button;
    heading.textContent = project.querySelector('strong').textContent.trim();
    document.getElementById('similar-project-summary').textContent = project.dataset.projectSummary;
    document.getElementById('similar-project-relevance').textContent = project.querySelector(':scope > span').textContent;
    const contact = project.querySelector('a.project-contact').cloneNode(true);
    document.getElementById('similar-project-contact').replaceChildren(contact);
    if (!dialog.open) showProjectPanel();
    else heading.focus({preventScroll: true});
    detail.scrollTop = 0;
    if (!dialog.matches(':modal')) conversation.scrollTop += button.getBoundingClientRect().top - offset;
  });

  new ResizeObserver(() => {
    if (!dialog.open || dialog.matches(':modal') === (chat.clientWidth < 720)) return;
    dialog.close();
    showProjectPanel();
  }).observe(chat);

  document.addEventListener('keydown', event => {
    if (!dialog.open || event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    dialog.close();
  });

  dialog.addEventListener('close', () => {
    if (dialog.open || !trigger?.getClientRects().length) return;
    trigger.focus({preventScroll: true});
    trigger.scrollIntoView({block: 'nearest'});
  });
})();
