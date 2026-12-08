(() => {
  const indicators = document.querySelector('.report-content .kpis');
  if (!indicators) return;

  const labels = [...indicators.querySelectorAll('.kpi .metric > .txt')];
  const range = document.createRange();

  function alignLabels() {
    for (const label of labels) {
      if (label.querySelector('br')) label.textContent = label.textContent;
    }
    const hasWrappedLabel = labels.some(label => {
      range.selectNodeContents(label);
      return range.getClientRects().length > 1;
    });
    if (!hasWrappedLabel) return;

    for (const label of labels) {
      const title = label.textContent;
      const phrase = title.indexOf(' com ');
      const breakAt = phrase > 0 ? phrase : title.lastIndexOf(' ');
      if (breakAt > 0) {
        label.replaceChildren(title.slice(0, breakAt), document.createElement('br'), title.slice(breakAt));
      }
    }
  }

  let previousWidth;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === previousWidth) return;
    previousWidth = entry.contentRect.width;
    alignLabels();
  }).observe(indicators);
  document.fonts.ready.then(alignLabels);
})();
