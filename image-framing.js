(() => {
  const byId = id => document.getElementById(id);
  const page = byId('page'), choice = byId('choice'), device = byId('screenSize');
  const measure = byId('measure'), crop = byId('crop'), photo = byId('photo');
  const fit = byId('fit'), status = byId('status');
  const canvas = byId('canvas'), reset = byId('reset'), toggle = byId('toggle');
  let settings, ratio, view, preview;
  const phone = () => device.value === '390';
  let images = [], drag;
  const current = () => images[choice.selectedIndex];

  // Measure the actual published frames at each breakpoint without running page scripts.
  function loadPage() {
    hideEditor('Loading published photos...');
    images = [];
    choice.replaceChildren();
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

  function hideEditor(message) {
    drag = null;
    preview = false;
    crop.hidden = photo.hidden = reset.disabled = toggle.disabled = fit.disabled = true;
    status.textContent = message;
    for (const key of ['zoom', 'x', 'y']) byId(key).value = '-';
  }

  function restore() {
    const img = current();
    if (!img) return;
    hideEditor('Loading photo...');
    fit.value = img.style.getPropertyValue('--fit').trim();
    const value = key => parseFloat(img.style.getPropertyValue((phone() ? '--phone-' : '--') + key));
    settings = { zoom:Math.round(value('zoom') * 100), x:value('x'), y:value('y') };
    byId('fields').textContent = phone() ? 'Phone settings' : 'Desktop settings';
    photo.alt = img.alt || img.dataset.frame;
    photo.src = img.src;
    if (photo.complete && photo.naturalWidth) ready();
  }

  function ready() {
    const img = current();
    if (!img || photo.src !== img.src) return;
    // Inactive slideshow slides use the dimensions of the visible slide.
    const frame = img.clientHeight ? img : images.find(el => el.dataset.frame === img.dataset.frame && el.clientHeight);
    ratio = frame?.clientWidth / frame?.clientHeight || photo.naturalWidth / photo.naturalHeight;
    photo.hidden = reset.disabled = toggle.disabled = fit.disabled = false;
    draw();
  }

  // Invert the site's object-fit, object-position and scale in original photo pixels.
  function rectangle(width, height, aspect, fill, {zoom, x, y}) {
    const h = (fill ? Math.min : Math.max)(width / aspect, height) * 100 / zoom;
    const w = h * aspect;
    return { w, h, left:(width - w) * x / 100, top:(height - h) * y / 100 };
  }

  function change(start, edge, dx, dy, width, height, aspect, fill) {
    const box = rectangle(width, height, aspect, fill, start);
    let { w, h, left, top } = box;
    let zoom = start.zoom;
    if (edge) {
      // Keep the opposite edge fixed and the perpendicular axis centred when possible.
      const factor = 1 + ({ left:-dx/w, right:dx/w, top:-dy/h, bottom:dy/h })[edge];
      const minZoom = fill ? Math.min(100, start.zoom) : 50;
      zoom = Math.max(minZoom, Math.min(300, Math.round(start.zoom / Math.max(.01, factor))));
      w *= start.zoom / zoom;
      h *= start.zoom / zoom;
      left += (box.w - w) * (edge === 'left' ? 1 : edge === 'right' ? 0 : .5);
      top += (box.h - h) * (edge === 'top' ? 1 : edge === 'bottom' ? 0 : .5);
    } else {
      left += dx;
      top += dy;
    }
    // A fitted image can be smaller than its frame, so the available travel may be negative.
    const percent = (pos, travel, fallback) => Math.abs(travel) < .001
      ? fallback : Math.max(0, Math.min(100, Math.round(100 * pos / travel)));
    return { zoom, x:percent(left, width - w, start.x), y:percent(top, height - h, start.y) };
  }

  function place(el, left, top, w, h) {
    Object.assign(el.style, { left:left+'px', top:top+'px', width:w+'px', height:h+'px' });
  }

  function draw() {
    if (photo.hidden) return;
    const width = photo.naturalWidth, height = photo.naturalHeight;
    const { w, h, left, top } = rectangle(width, height, ratio, fit.value === 'cover', settings);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    // Leave space for touch targets even on the outermost edges of the photo.
    const pad = preview ? 0 : 22;
    const viewW = preview ? w : Math.max(width, w);
    const viewH = preview ? h : Math.max(height, h);
    const scale = drag?.scale ?? Math.min((cw - pad*2) / viewW, (ch - pad*2) / viewH);
    const ox = drag?.ox ?? (cw - viewW*scale)/2 - (preview ? left : Math.min(0, left))*scale;
    const oy = drag?.oy ?? (ch - viewH*scale)/2 - (preview ? top : Math.min(0, top))*scale;
    view = { scale, ox, oy };
    place(photo, ox, oy, width*scale, height*scale);
    place(crop, ox + left*scale, oy + top*scale, w*scale, h*scale);
    crop.hidden = preview;
    photo.style.clipPath = preview ? 'inset(' + [top, width-left-w, height-top-h, left]
      .map(v => Math.max(0,v*scale)+'px').join(' ') + ')' : '';
    toggle.textContent = preview ? 'Edit crop' : 'Preview crop';
    status.textContent = preview ? 'Photo preview without text or shading.' :
      'Drag the edges to resize or the centre to move.';
    for (const key of ['zoom', 'x', 'y']) byId(key).value = settings[key];
  }

  function adjust(start, edge, dx, dy) {
    settings = change(start, edge, dx / view.scale, dy / view.scale,
      photo.naturalWidth, photo.naturalHeight, ratio, fit.value === 'cover');
    draw();
  }

  crop.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    e.preventDefault();
    crop.setPointerCapture(e.pointerId);
    drag = { ...view, id:e.pointerId, edge:e.target.dataset.edge, x:e.clientX, y:e.clientY, start:settings };
  };
  crop.onpointermove = e => {
    if (e.pointerId === drag?.id) adjust(drag.start, drag.edge, e.clientX-drag.x, e.clientY-drag.y);
  };
  crop.onlostpointercapture = () => { drag = null; draw(); };
  crop.onkeydown = e => {
    const step = e.shiftKey ? 15 : 3;
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    adjust(settings, e.target.dataset.edge, dx, dy);
  };
  toggle.onclick = () => { preview = !preview; draw(); };
  fit.onchange = () => {
    settings = { zoom:100, x:50, y:50 };
    preview = false;
    draw();
  };
  photo.onload = ready;
  photo.onerror = () => hideEditor('This image could not be loaded. Check its file in Pages CMS.');
  new ResizeObserver(draw).observe(canvas);
  page.onchange = loadPage;
  choice.onchange = reset.onclick = restore;
  device.onchange = () => {
    measure.width = device.value;
    requestAnimationFrame(restore);
  };
  if (Array.from(page.options).some(option => option.value === location.hash.slice(1))) page.value = location.hash.slice(1);
  loadPage();
})();
