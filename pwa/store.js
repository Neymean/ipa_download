(() => {
  const button = document.querySelector('#pwaHelp');
  const dialog = document.querySelector('#pwaDialog');
  const status = document.querySelector('#catalogState');
  const container = document.querySelector('#appsContainer');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const direct = new URLSearchParams(location.search).has('app');
  button.hidden = Boolean(standalone || direct);
  button.addEventListener('click', () => dialog.showModal());

  function updateStatus() {
    const cards = [...container.children];
    const visible = cards.filter(card => card.style.display !== 'none').length;
    const message = !navigator.onLine
      ? 'Офлайн. Для установки подключись к интернету.'
      : cards.length && visible === 0 ? 'Ничего не найдено.' : '';
    status.textContent = message;
    status.hidden = !message;
  }
  new MutationObserver(updateStatus).observe(container, {
    childList: true, subtree: true, attributes: true, attributeFilter: ['style'],
  });
  window.addEventListener('online', updateStatus);
  window.addEventListener('offline', updateStatus);
  updateStatus();

  function replaceBrokenIcon(image) {
    if (!(image instanceof HTMLImageElement) || !image.hasAttribute('data-fallback')) return;
    if (image.parentElement) image.parentElement.textContent = image.dataset.fallback || '•';
  }
  container.addEventListener('error', event => replaceBrokenIcon(event.target), true);
  container.querySelectorAll('img[data-fallback]').forEach(image => {
    if (image.complete && !image.naturalWidth) replaceBrokenIcon(image);
  });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }, { once: true });
  }
})();
