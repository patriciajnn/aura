(() => {
  const index = document.querySelector('.contents');

  function updateIndexPosition() {
    const inset = Number.parseFloat(getComputedStyle(index).top);
    const availableHeight = document.documentElement.clientHeight - 2 * inset;
    index.toggleAttribute('data-fits-viewport', index.getBoundingClientRect().height <= availableHeight);
  }

  new ResizeObserver(updateIndexPosition).observe(index);
  window.addEventListener('resize', updateIndexPosition);
  updateIndexPosition();
})();
