(() => {
  const summary = document.querySelector('.report-mobile-filters');
  const toggle = summary.querySelector('.report-filter-toggle');
  const activeFilters = summary.querySelector('.report-active-filters');
  const form = document.getElementById('dashboard-filters');
  const results = form.querySelector('.report-filter-results');
  const vp = form.querySelector('#filter-vp');
  const directory = form.querySelector('#filter-dir');
  const period = form.querySelector('#filter-period');
  const start = form.querySelector('#period-start');
  const end = form.querySelector('#period-end');

  function setExpanded(expanded) {
    toggle.setAttribute('aria-expanded', String(expanded));
    form.dataset.mobileFilters = expanded ? 'open' : 'closed';
  }

  function dateLabel(date) {
    return date.split('-').reverse().join('/');
  }

  function updateActiveFilters() {
    const entries = [];
    if (vp.value) entries.push(['VP', vp.selectedOptions[0].textContent]);
    if (directory.value) entries.push(['Diretoria', directory.selectedOptions[0].textContent]);
    if (period.value === 'custom') {
      if (!start.value || !end.value || !start.validity.valid || !end.validity.valid) return;
      entries.push(['Período', dateLabel(start.value) + ' a ' + dateLabel(end.value)]);
    } else if (period.value && period.value !== 'all') {
      entries.push(['Período', period.selectedOptions[0].textContent.split(' (')[0]]);
    }

    activeFilters.replaceChildren(...entries.map(([label, value]) => {
      const item = document.createElement('li');
      item.textContent = label + ' · ' + value;
      return item;
    }));
  }

  setExpanded(false);
  updateActiveFilters();
  summary.hidden = false;
  results.hidden = false;
  toggle.addEventListener('click', () => setExpanded(form.dataset.mobileFilters !== 'open'));
  results.addEventListener('click', () => {
    setExpanded(false);
    toggle.focus({preventScroll: true});
    toggle.scrollIntoView({block: 'nearest'});
  });
  form.addEventListener('change', updateActiveFilters);
})();
