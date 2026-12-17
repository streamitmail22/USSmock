(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pendingFocus;
  for (const question of document.querySelectorAll('.uss-question')) {
    // Wait for the native disclosure to settle. Ignore initial open panels and closes.
    question.addEventListener('click', () => {
      cancelAnimationFrame(pendingFocus);
      pendingFocus = requestAnimationFrame(() => {
        if (!question.parentElement.open) return;
        const header = document.querySelector('.uss-header');
        const offset = question.getBoundingClientRect().top - header.getBoundingClientRect().bottom - 16;
        if (Math.abs(offset) > 2) {
          window.scrollBy({ top: offset, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
        }
      });
    });
  }

  const counts = document.querySelectorAll('.uss-stat [data-count]');
  if (!counts.length || reducedMotion.matches || !('IntersectionObserver' in window)) return;

  function countUp(element) {
    const original = element.textContent.trim();
    const match = original.match(/^(\d{1,3}(?:,\d{3})+|\d+)(\+|%)?$/);
    if (!match) return;
    const total = Number(match[1].replaceAll(',', ''));
    if (!Number.isSafeInteger(total) || total < 1) return;
    const suffix = match[2] || '';
    const thousands = match[1].includes(',');
    const start = performance.now();
    element.setAttribute('aria-label', original);
    function render(now) {
      const progress = Math.min(1, Math.max(0, (now - start) / 1800));
      if (progress === 1 || reducedMotion.matches) {
        element.textContent = original;
        return;
      }
      const value = Math.floor(total * (1 - (1 - progress) ** 2));
      element.textContent = (thousands ? value.toLocaleString('en-CA') : value) + suffix;
      requestAnimationFrame(render);
    }
    render(start);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      countUp(entry.target);
    }
  }, { threshold: 0.2 });
  counts.forEach(element => observer.observe(element));
})();
