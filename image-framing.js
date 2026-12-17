(() => {
  const byId = id => document.getElementById(id);
  const page = byId('page'), choice = byId('choice'), device = byId('screenSize');
  const measure = byId('measure'), crop = byId('crop'), photo = byId('photo');
  const fit = byId('fit'), status = byId('status');
  const sliders = ['zoom', 'x', 'y'].map(byId);
  const [zoom, x, y] = sliders;
  const phone = () => device.value === '390';
  let images = [], drag;
  const current = () => images[choice.selectedIndex];

  // Measure the actual published frames at each breakpoint without running page scripts.
  function loadPage() {
    crop.hidden = true;
    images = [];
    choice.replaceChildren();
    status.textContent = 'Loading published photos…';
    byId('cms').href = 'https://app.pagescms.org/github/streamitmail22/USSmock/main/file/' + page.value;
    measure.width = device.value;
    measure.src = page.selectedOptions[0].dataset.path + '.html';
  }
  measure.onload = () => {
    const all = measure.contentDocument.querySelectorAll('img[data-frame]');
    images = Array.from(all).filter(img =>
      img.dataset.frame !== 'Thumbnail' && (img.dataset.frame === 'Navigation logo') === (page.value === 'shared'));
    for (const [i, img] of images.entries()) {
      choice.add(new Option((i + 1) + '. ' + img.dataset.frame + ' · ' + img.getAttribute('src').split('/').pop(), i));
    }
    if (!images.length) {
      status.textContent = 'No photos are published on this page.';
      return;
    }
    restore();
  };

  function restore() {
    const img = current();
    if (!img) return;
    fit.value = img.style.getPropertyValue('--fit').trim();
    for (const input of sliders) {
      const key = (phone() ? '--phone-' : '--') + input.id;
      input.value = Math.round(parseFloat(img.style.getPropertyValue(key)) * (input === zoom ? 100 : 1));
    }
    crop.hidden = true;
    status.textContent = 'Loading photo…';
    photo.src = img.src;
    photo.alt = img.alt || img.dataset.frame;
    update();
    if (photo.complete && photo.naturalWidth) resize();
  }

  function resize() {
    const img = current();
    if (!img || !photo.naturalWidth) return;
    // Inactive slideshow slides have no layout. Use the visible slide for their size.
    const frame = img.clientHeight ? img : images.find(el => el.dataset.frame === img.dataset.frame && el.clientHeight);
    const ratio = frame?.clientWidth / frame?.clientHeight || photo.naturalWidth / photo.naturalHeight;
    crop.style.aspectRatio = String(ratio);
    crop.style.width = 'min(100%, ' + (ratio * (innerWidth <= 740 ? 30 : 65)) + 'vh)';
    crop.hidden = false;
    status.textContent = phone() ? 'Use Phone zoom, Phone horizontal and Phone vertical. Fit applies to both screens.'
      : 'Use Zoom, Horizontal and Vertical. Zoom in if the photo already fits the frame.';
  }

  function update() {
    for (const input of sliders) input.previousElementSibling.value = input.value;
    const pos = x.value + '% ' + y.value + '%';
    photo.style.objectFit = fit.value;
    photo.style.objectPosition = pos;
    photo.style.transformOrigin = pos;
    photo.style.scale = zoom.value / 100;
  }

  crop.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || !photo.naturalWidth) return;
    crop.setPointerCapture(e.pointerId);
    const w = crop.clientWidth, h = crop.clientHeight;
    const scale = (fit.value === 'cover' ? Math.max : Math.min)(w / photo.naturalWidth, h / photo.naturalHeight) * zoom.value / 100;
    drag = { id:e.pointerId, left:e.clientX, top:e.clientY, x:+x.value, y:+y.value,
      dx:w - photo.naturalWidth * scale, dy:h - photo.naturalHeight * scale };
  };
  crop.onpointermove = e => {
    if (e.pointerId !== drag?.id) return;
    if (Math.abs(drag.dx) > 1) x.value = drag.x + 100 * (e.clientX - drag.left) / drag.dx;
    if (Math.abs(drag.dy) > 1) y.value = drag.y + 100 * (e.clientY - drag.top) / drag.dy;
    update();
  };
  crop.onlostpointercapture = () => { drag = null; };
  photo.onload = resize;
  photo.onerror = () => { status.textContent = 'This image could not be loaded. Check its file in Pages CMS.'; };
  window.addEventListener('resize', resize);
  page.onchange = loadPage;
  choice.onchange = byId('reset').onclick = restore;
  device.onchange = () => {
    measure.width = device.value;
    requestAnimationFrame(restore);
  };
  for (const input of [...sliders, fit]) input.oninput = update;
  if (Array.from(page.options).some(option => option.value === location.hash.slice(1))) page.value = location.hash.slice(1);
  loadPage();
})();
